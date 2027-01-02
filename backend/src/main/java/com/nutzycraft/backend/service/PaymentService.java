package com.nutzycraft.backend.service;

import com.nutzycraft.backend.dto.PaymentDTOs.*;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Milestone;
import com.nutzycraft.backend.entity.SystemSetting;
import com.nutzycraft.backend.entity.Transaction;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.MilestoneRepository;
import com.nutzycraft.backend.repository.SystemSettingRepository;
import com.nutzycraft.backend.repository.TransactionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

@Service
@Slf4j
public class PaymentService {

    public static final String DEFAULT_PLATFORM_FEE_PERCENT = "10";

    public static final String SETTING_BANK_NAME = "platform_bank_name";
    public static final String SETTING_BANK_BRANCH = "platform_bank_branch";
    public static final String SETTING_BANK_ACCOUNT_NAME = "platform_bank_account_name";
    public static final String SETTING_BANK_ACCOUNT_NUMBER = "platform_bank_account_number";
    public static final String SETTING_BANK_INSTRUCTIONS = "platform_bank_instructions";

    private static final String INBOUND_PROOF_PREFIX = "bank-transfer-proofs/inbound/job-";
    private static final String PAYOUT_PROOF_PREFIX = "bank-transfer-proofs/payout/tx-";
    private static final int MAX_REFERENCE_LENGTH = 100;
    private static final int MAX_REJECTION_REASON_LENGTH = 1000;

    private static final List<Transaction.TransactionStatus> ACTIVE_INBOUND_STATUSES =
            List.of(Transaction.TransactionStatus.PENDING, Transaction.TransactionStatus.RECEIVED);

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private MilestoneRepository milestoneRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private SystemSettingRepository systemSettingRepository;

    @Autowired
    private FreelancerRepository freelancerRepository;

    @Autowired
    private FileUploadService fileUploadService;

    @Autowired
    private BankSlipValidator bankSlipValidator;

    @Autowired
    private NotificationService notificationService;

    // ─── Platform Bank Details ────────────────────────────────────────────────

    public PlatformBankDetailsDTO getPlatformBankDetails() {
        return new PlatformBankDetailsDTO(
                getSetting(SETTING_BANK_NAME),
                getSetting(SETTING_BANK_BRANCH),
                getSetting(SETTING_BANK_ACCOUNT_NAME),
                getSetting(SETTING_BANK_ACCOUNT_NUMBER),
                getSetting(SETTING_BANK_INSTRUCTIONS),
                "LKR"
        );
    }

    private String getSetting(String key) {
        return systemSettingRepository.findById(key)
                .map(SystemSetting::getValue)
                .orElse("");
    }

    public double getPlatformFeePercent() {
        return getAgencyMarginPercent();
    }

    private double getAgencyMarginPercent() {
        String marginStr = systemSettingRepository.findById("platform_fee")
                .map(SystemSetting::getValue)
                .orElse(DEFAULT_PLATFORM_FEE_PERCENT);
        try {
            double val = Double.parseDouble(marginStr);
            return (val >= 0 && val <= 100) ? val : Double.parseDouble(DEFAULT_PLATFORM_FEE_PERCENT);
        } catch (NumberFormatException e) {
            return Double.parseDouble(DEFAULT_PLATFORM_FEE_PERCENT);
        }
    }

    // ─── Client Inbound Bank Transfer Submission ──────────────────────────────

    @Transactional
    public TransactionDTO submitInboundBankTransfer(
            MultipartFile proof,
            Long milestoneId,
            Long jobId,
            Long transactionId,
            String referenceNumber,
            String callerEmail,
            boolean isAdmin) {

        BankSlipValidator.ValidatedSlip slip = bankSlipValidator.validate(proof);
        String cleanRef = sanitizeReferenceNumber(referenceNumber);

        Transaction targetTx = null;
        Milestone milestone = null;
        Job job = null;
        double serverAmount;
        String description;

        if (transactionId != null) {
            Transaction existing = transactionRepository.findByIdForUpdate(transactionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found"));
            if (existing.getType() != Transaction.TransactionType.INBOUND_BANK_TRANSFER) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Proof can only be attached to inbound bank transfers");
            }
            if (existing.getMilestoneId() != null) {
                milestone = milestoneRepository.findById(existing.getMilestoneId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Milestone not found"));
                job = milestone.getJob();
            } else if (existing.getJobId() != null) {
                job = jobRepository.findById(existing.getJobId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
            } else {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Transaction is not linked to a job or milestone");
            }
            requireJobClientOrAdmin(job, callerEmail, isAdmin, "Only the job client can submit payment proof");

            if (existing.getStatus() == Transaction.TransactionStatus.RECEIVED) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This payment has already been approved");
            }
            if (existing.getStatus() == Transaction.TransactionStatus.PENDING) {
                if (hasText(existing.getProofKey())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Payment proof has already been submitted and is awaiting admin review");
                }
                // Attach proof to existing PENDING row created by completeJob()
                targetTx = existing;
                serverAmount = existing.getAmount() != null ? existing.getAmount() : 0.0;
                description = existing.getDescription();
            } else {
                // REJECTED: preserve audit row and create a new PENDING submission
                ensureNoActiveInbound(job.getId(), milestone != null ? milestone.getId() : null);
                if (milestone != null && "PAID".equalsIgnoreCase(milestone.getStatus())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Milestone has already been paid");
                }
                serverAmount = milestone != null
                        ? requirePositiveAmount(milestone.getAmount(), "Milestone amount must be greater than zero")
                        : requirePositiveAmount(job.getBudget(), "Job budget must be greater than zero");
                description = milestone != null
                        ? buildMilestoneDescription(job, milestone)
                        : buildJobDescription(job);
            }
        } else if (milestoneId != null) {
            milestone = milestoneRepository.findById(milestoneId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Milestone not found"));
            job = milestone.getJob();
            requireJobClientOrAdmin(job, callerEmail, isAdmin, "Only the job client can fund this milestone");
            if ("PAID".equalsIgnoreCase(milestone.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Milestone has already been paid");
            }
            ensureNoActiveInbound(job.getId(), milestone.getId());
            serverAmount = requirePositiveAmount(milestone.getAmount(), "Milestone amount must be greater than zero");
            description = buildMilestoneDescription(job, milestone);
        } else if (jobId != null) {
            job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
            requireJobClientOrAdmin(job, callerEmail, isAdmin, "Only the job client can submit payment proof for this job");

            // If completeJob() already created a PENDING row without proof, attach to it instead of duplicating
            Optional<Transaction> pendingJobTx = transactionRepository
                    .findFirstByJobIdAndMilestoneIdIsNullAndTypeAndStatusOrderByDateDesc(
                            job.getId(),
                            Transaction.TransactionType.INBOUND_BANK_TRANSFER,
                            Transaction.TransactionStatus.PENDING);
            if (pendingJobTx.isPresent()) {
                Transaction locked = transactionRepository.findByIdForUpdate(pendingJobTx.get().getId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found"));
                if (hasText(locked.getProofKey())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Payment proof for this job has already been submitted and is awaiting admin review");
                }
                targetTx = locked;
                serverAmount = locked.getAmount() != null ? locked.getAmount() : requirePositiveAmount(job.getBudget(), "Job budget must be greater than zero");
                description = locked.getDescription();
            } else {
                ensureNoActiveInbound(job.getId(), null);
                serverAmount = requirePositiveAmount(job.getBudget(), "Job budget must be greater than zero");
                description = buildJobDescription(job);
            }
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "milestoneId, jobId, or transactionId is required");
        }

        if (serverAmount <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment amount must be greater than zero");
        }

        String proofKey = fileUploadService.uploadPrivateBytes(
                slip.bytes(),
                INBOUND_PROOF_PREFIX + job.getId(),
                slip.sanitizedFilename(),
                slip.contentType()
        );

        Transaction saved;
        try {
            Transaction tx = targetTx != null ? targetTx : new Transaction();
            if (targetTx == null) {
                tx.setDescription(description);
                tx.setRelatedUser(job.getClient());
                tx.setAmount(roundCurrency(serverAmount));
                tx.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
                tx.setStatus(Transaction.TransactionStatus.PENDING);
                tx.setDate(LocalDateTime.now());
                tx.setJobId(job.getId());
                tx.setMilestoneId(milestone != null ? milestone.getId() : null);
                if (job.getFreelancer() != null) {
                    freelancerRepository.findByUser_Id(job.getFreelancer().getId())
                            .ifPresent(fl -> tx.setFreelancerId(fl.getId()));
                }
            }
            tx.setReferenceNumber(cleanRef);
            tx.setProofKey(proofKey);
            tx.setProofContentType(slip.contentType());
            tx.setProofUploadedAt(LocalDateTime.now());
            tx.setRejectionReason(null);
            saved = transactionRepository.save(tx);
        } catch (DataIntegrityViolationException e) {
            deletePrivateFileQuietly(proofKey);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An active bank transfer already exists for this job or milestone");
        } catch (RuntimeException e) {
            deletePrivateFileQuietly(proofKey);
            throw e;
        }

        String clientName = job.getClient() != null ? job.getClient().getDisplayName() : "A client";
        String formattedAmount = formatAmount(saved.getAmount());
        notificationService.notifyAdmin(
                "Bank Transfer Proof Submitted",
                clientName + " submitted payment proof of LKR " + formattedAmount + " for " + saved.getDescription() + ".",
                "INFO",
                "/admin/finance",
                "bank-transfer-submitted-admin",
                Map.of(
                        "client_name", clientName,
                        "description", saved.getDescription(),
                        "amount", formattedAmount
                )
        );

        return toTransactionDTO(saved, true);
    }

    // ─── Job Completion ───────────────────────────────────────────────────────

    /**
     * Called when a client completes a job directly. Records a PENDING inbound bank
     * transfer awaiting client proof submission and admin confirmation before queueing
     * the subcontractor payout. Avoids double-counting milestones or job-level transfers.
     */
    @Transactional
    public void completeJob(Long jobId) {
        if (jobId == null) {
            throw new IllegalArgumentException("Job ID cannot be null");
        }
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));

        if (!"IN_PROGRESS".equals(job.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Job must be IN_PROGRESS to complete");
        }

        if (job.getFreelancer() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No freelancer assigned to this job");
        }

        List<Milestone> milestones = milestoneRepository.findByJobId(jobId);
        boolean anyMilestoneAlreadyActiveOrPaid = milestones.stream()
                .anyMatch(m -> "PAID".equalsIgnoreCase(m.getStatus())
                        || transactionRepository.existsByMilestoneIdAndTypeAndStatusIn(
                                m.getId(), Transaction.TransactionType.INBOUND_BANK_TRANSFER, ACTIVE_INBOUND_STATUSES));

        boolean jobLevelTransferExists = transactionRepository.existsByJobIdAndMilestoneIdIsNullAndTypeAndStatusIn(
                jobId, Transaction.TransactionType.INBOUND_BANK_TRANSFER, ACTIVE_INBOUND_STATUSES);

        if (!anyMilestoneAlreadyActiveOrPaid && !jobLevelTransferExists
                && job.getBudget() != null && job.getBudget() > 0) {
            Freelancer freelancer = freelancerRepository.findByUser_Id(job.getFreelancer().getId()).orElse(null);

            Transaction inboundTx = new Transaction();
            inboundTx.setDescription(buildJobDescription(job));
            inboundTx.setRelatedUser(job.getClient());
            inboundTx.setAmount(roundCurrency(job.getBudget()));
            inboundTx.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
            inboundTx.setStatus(Transaction.TransactionStatus.PENDING);
            inboundTx.setDate(LocalDateTime.now());
            inboundTx.setJobId(job.getId());
            if (freelancer != null) {
                inboundTx.setFreelancerId(freelancer.getId());
            }
            transactionRepository.save(inboundTx);
        }

        int maxSteps = 4;
        if (job.getTimelineLabels() != null && !job.getTimelineLabels().trim().isEmpty()) {
            maxSteps = Math.max(1, job.getTimelineLabels().split(",").length);
        }
        job.setCurrentStep(maxSteps);
        job.setStatus("COMPLETED");
        jobRepository.save(job);

        if (notificationService != null && job.getFreelancer() != null) {
            String clientName = job.getClient() != null ? job.getClient().getDisplayName() : "The client";
            String jobTitle = job.getTitle() != null ? job.getTitle() : "your project";
            notificationService.notifyUser(
                    job.getFreelancer(),
                    "Project Completed!",
                    clientName + " marked \"" + jobTitle + "\" as completed.",
                    "SUCCESS",
                    "/freelancer/track-job?jobId=" + job.getId(),
                    "job-completed-freelancer",
                    Map.of(
                            "freelancer_name", job.getFreelancer().getDisplayName(),
                            "client_name", clientName,
                            "job_title", jobTitle
                    )
            );
        }
    }

    // ─── Admin Inbound Approval / Rejection ───────────────────────────────────

    @Transactional
    public Transaction confirmInboundBankTransfer(Long transactionId) {
        return confirmInboundBankTransfer(transactionId, null);
    }

    /**
     * Admin approves a client's inbound bank transfer after verifying the uploaded proof slip.
     * Requires proofKey to be present. Transitions PENDING → RECEIVED, marks linked milestone PAID,
     * queues the net OUTBOUND_MANUAL payout, and notifies both client and freelancer.
     */
    @Transactional
    public Transaction confirmInboundBankTransfer(Long transactionId, String adminEmail) {
        if (transactionId == null) {
            throw new IllegalArgumentException("Transaction ID cannot be null");
        }
        Transaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found: " + transactionId));

        if (tx.getType() != Transaction.TransactionType.INBOUND_BANK_TRANSFER) {
            throw new IllegalArgumentException("Only INBOUND_BANK_TRANSFER transactions can be confirmed");
        }
        if (tx.getStatus() == Transaction.TransactionStatus.RECEIVED) {
            throw new IllegalArgumentException("Inbound bank transfer is already confirmed");
        }
        if (tx.getStatus() != Transaction.TransactionStatus.PENDING) {
            throw new IllegalArgumentException("Only PENDING inbound bank transfers can be confirmed");
        }
        if (!hasText(tx.getProofKey())) {
            throw new IllegalArgumentException("Client payment proof slip is required before confirming this bank transfer");
        }

        tx.setStatus(Transaction.TransactionStatus.RECEIVED);
        tx.setReviewedAt(LocalDateTime.now());
        tx.setReviewedByEmail(adminEmail);
        tx.setRejectionReason(null);
        Transaction saved = transactionRepository.save(tx);

        Job job = null;
        Milestone milestone = null;
        User freelancerUser = null;
        String payoutDesc = "Subcontractor Payout: " + (saved.getDescription() != null ? saved.getDescription() : "Project");

        if (saved.getMilestoneId() != null) {
            milestone = milestoneRepository.findById(saved.getMilestoneId()).orElse(null);
            if (milestone != null) {
                milestone.setStatus("PAID");
                milestoneRepository.save(milestone);
                job = milestone.getJob();
                if (job != null && job.getFreelancer() != null) {
                    freelancerUser = job.getFreelancer();
                    payoutDesc = "Subcontractor Payout: " + job.getTitle() + " - " + milestone.getTitle();
                }
            }
        }

        if (job == null && saved.getJobId() != null) {
            job = jobRepository.findById(saved.getJobId()).orElse(null);
            if (freelancerUser == null && job != null && job.getFreelancer() != null) {
                freelancerUser = job.getFreelancer();
            }
        }

        if (freelancerUser == null && saved.getFreelancerId() != null) {
            Freelancer fl = freelancerRepository.findById(saved.getFreelancerId()).orElse(null);
            if (fl != null) {
                freelancerUser = fl.getUser();
            }
        }

        Long resolvedJobId = saved.getJobId() != null ? saved.getJobId() : (job != null ? job.getId() : null);
        Transaction payoutTx = null;
        if (freelancerUser != null && saved.getAmount() != null && saved.getAmount() > 0) {
            payoutTx = queueSubcontractorPayout(payoutDesc, freelancerUser, saved.getAmount(), resolvedJobId, saved.getMilestoneId());
        }

        // Notify client
        User clientUser = saved.getRelatedUser() != null ? saved.getRelatedUser() : (job != null ? job.getClient() : null);
        String formattedGross = formatAmount(saved.getAmount());
        String clientLink = resolvedJobId != null ? "/client/track-job?jobId=" + resolvedJobId : "/client/my-jobs";
        notificationService.notifyUser(
                clientUser,
                "Payment Approved",
                "Your bank transfer of LKR " + formattedGross + " for " + saved.getDescription() + " has been approved.",
                "SUCCESS",
                clientLink,
                "bank-transfer-approved-client",
                Map.of(
                        "client_name", clientUser != null ? clientUser.getDisplayName() : "Client",
                        "description", saved.getDescription() != null ? saved.getDescription() : "your project",
                        "amount", formattedGross
                )
        );

        // Notify freelancer
        if (freelancerUser != null && payoutTx != null) {
            String formattedNet = formatAmount(payoutTx.getAmount());
            notificationService.notifyUser(
                    freelancerUser,
                    "Client Payment Received",
                    "Payment for " + saved.getDescription() + " was confirmed. You can now request your payout of LKR " + formattedNet + ".",
                    "SUCCESS",
                    "/freelancer/earnings",
                    "bank-transfer-approved-freelancer",
                    Map.of(
                            "freelancer_name", freelancerUser.getDisplayName(),
                            "description", saved.getDescription() != null ? saved.getDescription() : "your project",
                            "amount", formattedNet
                    )
            );
        }

        return saved;
    }

    /**
     * Admin rejects an inbound bank transfer proof with a reason. Preserves the row as REJECTED
     * audit history so the client can submit a new transfer slip.
     */
    @Transactional
    public Transaction rejectInboundBankTransfer(Long transactionId, String reason, String adminEmail) {
        if (transactionId == null) {
            throw new IllegalArgumentException("Transaction ID cannot be null");
        }
        Transaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found: " + transactionId));

        if (tx.getType() != Transaction.TransactionType.INBOUND_BANK_TRANSFER) {
            throw new IllegalArgumentException("Only INBOUND_BANK_TRANSFER transactions can be rejected");
        }
        if (tx.getStatus() != Transaction.TransactionStatus.PENDING) {
            throw new IllegalArgumentException("Only PENDING inbound bank transfers can be rejected");
        }

        String cleanedReason = sanitizeReason(reason);
        tx.setStatus(Transaction.TransactionStatus.REJECTED);
        tx.setReviewedAt(LocalDateTime.now());
        tx.setReviewedByEmail(adminEmail);
        tx.setRejectionReason(cleanedReason);
        Transaction saved = transactionRepository.save(tx);

        Long resolvedJobId = saved.getJobId();
        if (resolvedJobId == null && saved.getMilestoneId() != null) {
            resolvedJobId = milestoneRepository.findById(saved.getMilestoneId())
                    .map(Milestone::getJob)
                    .map(Job::getId)
                    .orElse(null);
        }
        String clientLink = resolvedJobId != null ? "/client/track-job?jobId=" + resolvedJobId : "/client/my-jobs";
        User clientUser = saved.getRelatedUser();
        String messageReason = cleanedReason != null
                ? cleanedReason
                : "Please verify the transfer details and upload a clear receipt.";
        notificationService.notifyUser(
                clientUser,
                "Payment Proof Rejected",
                "Your bank transfer proof for " + saved.getDescription() + " was rejected: " + messageReason,
                "WARNING",
                clientLink,
                "bank-transfer-rejected-client",
                Map.of(
                        "client_name", clientUser != null ? clientUser.getDisplayName() : "Client",
                        "description", saved.getDescription() != null ? saved.getDescription() : "your project",
                        "reason", messageReason
                )
        );

        return saved;
    }

    // ─── Freelancer Payout Request ────────────────────────────────────────────

    /**
     * Freelancer requests a manual bank transfer payout for an approved (PENDING) OUTBOUND_MANUAL entry.
     * Requires saved bank account details and notifies the admin.
     */
    @Transactional
    public TransactionDTO requestPayout(Long transactionId, String freelancerEmail) {
        if (transactionId == null) {
            throw new IllegalArgumentException("Transaction ID cannot be null");
        }
        Transaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found"));

        if (tx.getType() != Transaction.TransactionType.OUTBOUND_MANUAL) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only outbound payout transactions can be requested");
        }
        if (tx.getRelatedUser() == null || tx.getRelatedUser().getEmail() == null
                || !tx.getRelatedUser().getEmail().equalsIgnoreCase(freelancerEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to request this payout");
        }
        if (tx.getStatus() != Transaction.TransactionStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PENDING payouts can be requested");
        }

        Freelancer fl = resolveFreelancer(tx);
        if (fl == null
                || !hasText(fl.getBankName())
                || !hasText(fl.getBankAccountName())
                || !hasText(fl.getBankAccountNumber())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Please add your bank account details (bank name, account name, and account number) in your profile before requesting a payout");
        }

        tx.setStatus(Transaction.TransactionStatus.PROCESSING);
        tx.setRequestedAt(LocalDateTime.now());
        Transaction saved = transactionRepository.save(tx);

        String freelancerName = saved.getRelatedUser().getDisplayName();
        String formattedAmount = formatAmount(saved.getAmount());
        // Never put bank account numbers in notifications/emails
        notificationService.notifyAdmin(
                "Freelancer Payout Requested",
                freelancerName + " requested a payout of LKR " + formattedAmount + " (" + saved.getDescription() + ").",
                "INFO",
                "/admin/finance",
                "payout-requested-admin",
                Map.of(
                        "freelancer_name", freelancerName,
                        "description", saved.getDescription() != null ? saved.getDescription() : "Project payout",
                        "amount", formattedAmount,
                        "bank_name", fl.getBankName()
                )
        );

        return toTransactionDTO(saved, true);
    }

    // ─── Admin Payout Settlement & Slip Upload ────────────────────────────────

    /**
     * Admin marks a manual bank transfer payout (PENDING or PROCESSING) as SETTLED.
     * Requires a valid transfer slip proof file.
     */
    @Transactional
    public TransactionDTO settlePayout(
            Long transactionId,
            MultipartFile proof,
            String referenceNumber,
            String adminEmail) {
        if (transactionId == null) {
            throw new IllegalArgumentException("Transaction ID cannot be null");
        }
        BankSlipValidator.ValidatedSlip slip = bankSlipValidator.validate(proof);
        String cleanRef = sanitizeReferenceNumber(referenceNumber);

        Transaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found: " + transactionId));

        if (tx.getType() != Transaction.TransactionType.OUTBOUND_MANUAL) {
            throw new IllegalArgumentException("Only OUTBOUND_MANUAL transactions can be settled");
        }
        if (tx.getStatus() == Transaction.TransactionStatus.SETTLED) {
            throw new IllegalArgumentException("Payout is already settled");
        }
        if (tx.getStatus() != Transaction.TransactionStatus.PENDING
                && tx.getStatus() != Transaction.TransactionStatus.PROCESSING) {
            throw new IllegalArgumentException("Only PENDING or PROCESSING payouts can be settled");
        }

        String previousKey = tx.getProofKey();
        String newProofKey = fileUploadService.uploadPrivateBytes(
                slip.bytes(),
                PAYOUT_PROOF_PREFIX + tx.getId(),
                slip.sanitizedFilename(),
                slip.contentType()
        );

        Transaction saved;
        try {
            tx.setStatus(Transaction.TransactionStatus.SETTLED);
            tx.setProofKey(newProofKey);
            tx.setProofContentType(slip.contentType());
            tx.setProofUploadedAt(LocalDateTime.now());
            tx.setSettledAt(LocalDateTime.now());
            tx.setSettledByEmail(adminEmail);
            if (cleanRef != null) {
                tx.setReferenceNumber(cleanRef);
            }
            saved = transactionRepository.save(tx);
        } catch (RuntimeException e) {
            deletePrivateFileQuietly(newProofKey);
            throw e;
        }

        if (hasText(previousKey) && !Objects.equals(previousKey, newProofKey)) {
            deletePrivateFileQuietly(previousKey);
        }

        User freelancerUser = saved.getRelatedUser();
        String formattedAmount = formatAmount(saved.getAmount());
        notificationService.notifyUser(
                freelancerUser,
                "Payout Transferred",
                "Your payout of LKR " + formattedAmount + " for " + saved.getDescription()
                        + " has been transferred. View your transfer slip in Earnings.",
                "SUCCESS",
                "/freelancer/earnings",
                "payout-settled-freelancer",
                Map.of(
                        "freelancer_name", freelancerUser != null ? freelancerUser.getDisplayName() : "Freelancer",
                        "description", saved.getDescription() != null ? saved.getDescription() : "your project",
                        "amount", formattedAmount
                )
        );

        return toTransactionDTO(saved, true);
    }

    /**
     * Allows an admin to replace/update the transfer slip proof on an OUTBOUND_MANUAL payout.
     */
    @Transactional
    public TransactionDTO uploadPayoutProof(Long transactionId, MultipartFile proof, String referenceNumber) {
        if (transactionId == null) {
            throw new IllegalArgumentException("Transaction ID cannot be null");
        }
        BankSlipValidator.ValidatedSlip slip = bankSlipValidator.validate(proof);
        String cleanRef = sanitizeReferenceNumber(referenceNumber);

        Transaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found: " + transactionId));

        if (tx.getType() != Transaction.TransactionType.OUTBOUND_MANUAL) {
            throw new IllegalArgumentException("Only OUTBOUND_MANUAL transactions support payout proof uploads");
        }

        String previousKey = tx.getProofKey();
        String newProofKey = fileUploadService.uploadPrivateBytes(
                slip.bytes(),
                PAYOUT_PROOF_PREFIX + tx.getId(),
                slip.sanitizedFilename(),
                slip.contentType()
        );

        Transaction saved;
        try {
            tx.setProofKey(newProofKey);
            tx.setProofContentType(slip.contentType());
            tx.setProofUploadedAt(LocalDateTime.now());
            if (cleanRef != null) {
                tx.setReferenceNumber(cleanRef);
            }
            saved = transactionRepository.save(tx);
        } catch (RuntimeException e) {
            deletePrivateFileQuietly(newProofKey);
            throw e;
        }

        if (hasText(previousKey) && !Objects.equals(previousKey, newProofKey)) {
            deletePrivateFileQuietly(previousKey);
        }

        return toTransactionDTO(saved, true);
    }

    // ─── Queries & Proof Retrieval ────────────────────────────────────────────

    public List<TransactionDTO> getMyTransactions(String callerEmail) {
        return transactionRepository.findByRelatedUser_EmailOrderByDateDesc(callerEmail).stream()
                .map(tx -> toTransactionDTO(tx, true))
                .toList();
    }

    public ProofUrlDTO getTransactionProofUrl(Long transactionId, String callerEmail, boolean isAdmin) {
        Transaction tx = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found"));

        boolean isOwner = tx.getRelatedUser() != null
                && tx.getRelatedUser().getEmail() != null
                && tx.getRelatedUser().getEmail().equalsIgnoreCase(callerEmail);

        if (!isAdmin && !isOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to view this proof slip");
        }
        if (!hasText(tx.getProofKey())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No proof slip has been uploaded for this transaction");
        }

        String url = generateProofUrlSafe(tx);
        if (url == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to generate download link");
        }
        return new ProofUrlDTO(tx.getId(), url, FileUploadService.PRESIGNED_URL_MINUTES);
    }

    public JobPaymentSummaryDTO getJobPaymentSummary(Long jobId, String callerEmail, boolean isAdmin) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));

        boolean isClient = isEmailMatch(job.getClient(), callerEmail);
        boolean isFreelancer = isEmailMatch(job.getFreelancer(), callerEmail);
        if (!isAdmin && !isClient && !isFreelancer) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant on this job");
        }

        boolean canSeeInboundProof = isAdmin || isClient;
        boolean canSeePayoutDetails = isAdmin || isFreelancer;

        List<Milestone> milestones = milestoneRepository.findByJobId(jobId);
        List<Transaction> jobTxs = new ArrayList<>(transactionRepository.findByJobIdOrderByDateDesc(jobId));
        Set<Long> seenIds = new HashSet<>();
        for (Transaction t : jobTxs) {
            seenIds.add(t.getId());
        }
        // Include any milestone-linked rows that lacked jobId
        for (Milestone m : milestones) {
            for (Transaction t : transactionRepository.findByMilestoneIdOrderByDateDesc(m.getId())) {
                if (seenIds.add(t.getId())) {
                    jobTxs.add(t);
                }
            }
        }

        List<MilestonePaymentStatusDTO> milestoneDTOs = milestones.stream().map(m -> {
            Transaction inbound = pickBestInbound(jobTxs, m.getId());
            Transaction payout = jobTxs.stream()
                    .filter(t -> t.getType() == Transaction.TransactionType.OUTBOUND_MANUAL
                            && Objects.equals(t.getMilestoneId(), m.getId()))
                    .findFirst()
                    .orElse(null);

            String paymentStatus = derivePaymentStatus(inbound, "PAID".equalsIgnoreCase(m.getStatus()));
            return new MilestonePaymentStatusDTO(
                    m.getId(),
                    m.getTitle(),
                    m.getAmount(),
                    m.getStatus(),
                    paymentStatus,
                    inbound != null ? inbound.getId() : null,
                    inbound != null && inbound.getStatus() != null ? inbound.getStatus().name() : null,
                    inbound != null ? inbound.getReferenceNumber() : null,
                    inbound != null && hasText(inbound.getProofKey()),
                    (canSeeInboundProof && inbound != null) ? generateProofUrlSafe(inbound) : null,
                    inbound != null ? inbound.getRejectionReason() : null,
                    inbound != null ? inbound.getReviewedAt() : null,
                    (canSeePayoutDetails && payout != null) ? payout.getId() : null,
                    (canSeePayoutDetails && payout != null && payout.getStatus() != null) ? payout.getStatus().name() : null,
                    (canSeePayoutDetails && payout != null) ? payout.getAmount() : null,
                    canSeePayoutDetails && payout != null && hasText(payout.getProofKey()),
                    (canSeePayoutDetails && payout != null) ? generateProofUrlSafe(payout) : null
            );
        }).toList();

        Transaction jobInbound = pickBestInbound(jobTxs, null);
        Transaction jobPayout = jobTxs.stream()
                .filter(t -> t.getType() == Transaction.TransactionType.OUTBOUND_MANUAL && t.getMilestoneId() == null)
                .findFirst()
                .orElse(null);

        String jobPaymentStatus = derivePaymentStatus(jobInbound, false);
        TransactionDTO jobInboundDTO = jobInbound != null
                ? toTransactionDTO(jobInbound, canSeeInboundProof)
                : null;
        TransactionDTO jobPayoutDTO = (canSeePayoutDetails && jobPayout != null)
                ? toTransactionDTO(jobPayout, true)
                : null;

        return new JobPaymentSummaryDTO(
                job.getId(),
                job.getTitle(),
                job.getBudget(),
                job.getStatus(),
                jobPaymentStatus,
                jobInboundDTO,
                jobPayoutDTO,
                milestoneDTOs
        );
    }

    public String generateProofUrlSafe(Transaction tx) {
        if (tx == null || !hasText(tx.getProofKey())) {
            return null;
        }
        try {
            return fileUploadService.generatePresignedGetUrl(tx.getProofKey(), tx.getProofContentType(), true);
        } catch (Exception e) {
            log.warn("Failed to sign proof URL for transaction {}: {}", tx.getId(), e.getMessage());
            return null;
        }
    }

    public TransactionDTO toTransactionDTO(Transaction tx, boolean includeProofUrl) {
        boolean hasProof = hasText(tx.getProofKey());
        String proofUrl = (includeProofUrl && hasProof) ? generateProofUrlSafe(tx) : null;
        return new TransactionDTO(
                tx.getId(),
                tx.getDescription(),
                tx.getAmount(),
                tx.getType() != null ? tx.getType().name() : null,
                tx.getStatus() != null ? tx.getStatus().name() : null,
                tx.getDate(),
                tx.getJobId(),
                tx.getMilestoneId(),
                tx.getFreelancerId(),
                tx.getReferenceNumber(),
                hasProof,
                proofUrl,
                tx.getProofUploadedAt(),
                tx.getReviewedAt(),
                tx.getRejectionReason(),
                tx.getRequestedAt(),
                tx.getSettledAt()
        );
    }

    // ─── Internal Helpers ─────────────────────────────────────────────────────

    private Transaction queueSubcontractorPayout(
            String description,
            User freelancerUser,
            double grossAmount,
            Long jobId,
            Long milestoneId) {
        if (freelancerUser == null || grossAmount <= 0) {
            return null;
        }
        if (milestoneId != null && transactionRepository.existsByMilestoneIdAndType(
                milestoneId, Transaction.TransactionType.OUTBOUND_MANUAL)) {
            return null;
        }
        if (milestoneId == null && jobId != null && transactionRepository.existsByJobIdAndMilestoneIdIsNullAndType(
                jobId, Transaction.TransactionType.OUTBOUND_MANUAL)) {
            return null;
        }

        double marginPercentage = getAgencyMarginPercent();
        BigDecimal gross = BigDecimal.valueOf(grossAmount);
        BigDecimal margin = gross.multiply(BigDecimal.valueOf(marginPercentage))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        double subcontractorPayout = gross.subtract(margin).setScale(2, RoundingMode.HALF_UP).doubleValue();
        if (subcontractorPayout <= 0) {
            return null;
        }

        Freelancer freelancer = freelancerRepository.findByUser_Id(freelancerUser.getId()).orElse(null);

        Transaction payoutTx = new Transaction();
        payoutTx.setDescription(description);
        payoutTx.setRelatedUser(freelancerUser);
        payoutTx.setAmount(subcontractorPayout);
        payoutTx.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payoutTx.setStatus(Transaction.TransactionStatus.PENDING);
        payoutTx.setDate(LocalDateTime.now());
        payoutTx.setJobId(jobId);
        payoutTx.setMilestoneId(milestoneId);
        if (freelancer != null) {
            payoutTx.setFreelancerId(freelancer.getId());
        }
        return transactionRepository.save(payoutTx);
    }

    private void ensureNoActiveInbound(Long jobId, Long milestoneId) {
        boolean exists = milestoneId != null
                ? transactionRepository.existsByMilestoneIdAndTypeAndStatusIn(
                        milestoneId, Transaction.TransactionType.INBOUND_BANK_TRANSFER, ACTIVE_INBOUND_STATUSES)
                : transactionRepository.existsByJobIdAndMilestoneIdIsNullAndTypeAndStatusIn(
                        jobId, Transaction.TransactionType.INBOUND_BANK_TRANSFER, ACTIVE_INBOUND_STATUSES);
        if (exists) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A bank transfer is already pending approval or completed for this item");
        }
    }

    private Transaction pickBestInbound(List<Transaction> txs, Long milestoneId) {
        List<Transaction> matching = txs.stream()
                .filter(t -> t.getType() == Transaction.TransactionType.INBOUND_BANK_TRANSFER
                        && Objects.equals(t.getMilestoneId(), milestoneId))
                .toList();
        return matching.stream()
                .filter(t -> t.getStatus() == Transaction.TransactionStatus.RECEIVED)
                .findFirst()
                .or(() -> matching.stream()
                        .filter(t -> t.getStatus() == Transaction.TransactionStatus.PENDING)
                        .findFirst())
                .or(() -> matching.stream().findFirst())
                .orElse(null);
    }

    private String derivePaymentStatus(Transaction inbound, boolean milestoneMarkedPaid) {
        if (milestoneMarkedPaid || (inbound != null && inbound.getStatus() == Transaction.TransactionStatus.RECEIVED)) {
            return "PAID";
        }
        if (inbound != null && inbound.getStatus() == Transaction.TransactionStatus.PENDING) {
            return hasText(inbound.getProofKey()) ? "PENDING_APPROVAL" : "UNPAID";
        }
        if (inbound != null && inbound.getStatus() == Transaction.TransactionStatus.REJECTED) {
            return "REJECTED";
        }
        return "UNPAID";
    }

    private Freelancer resolveFreelancer(Transaction tx) {
        if (tx.getFreelancerId() != null) {
            Optional<Freelancer> byId = freelancerRepository.findById(tx.getFreelancerId());
            if (byId.isPresent()) {
                return byId.get();
            }
        }
        if (tx.getRelatedUser() != null && tx.getRelatedUser().getId() != null) {
            return freelancerRepository.findByUser_Id(tx.getRelatedUser().getId()).orElse(null);
        }
        return null;
    }

    private void requireJobClientOrAdmin(Job job, String callerEmail, boolean isAdmin, String message) {
        if (isAdmin) {
            return;
        }
        if (job == null || !isEmailMatch(job.getClient(), callerEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, message);
        }
    }

    private boolean isEmailMatch(User user, String email) {
        return user != null && user.getEmail() != null && email != null
                && user.getEmail().equalsIgnoreCase(email);
    }

    private double requirePositiveAmount(Double amount, String message) {
        if (amount == null || amount <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return amount;
    }

    private double roundCurrency(double amount) {
        return BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private String formatAmount(Double amount) {
        double safe = amount != null ? amount : 0.0;
        return BigDecimal.valueOf(safe).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String buildMilestoneDescription(Job job, Milestone milestone) {
        String jobTitle = job != null && hasText(job.getTitle()) ? job.getTitle() : "Project";
        String milestoneTitle = hasText(milestone.getTitle()) ? milestone.getTitle() : "Milestone";
        return "Milestone Payment: " + jobTitle + " - " + milestoneTitle;
    }

    private String buildJobDescription(Job job) {
        String jobTitle = job != null && hasText(job.getTitle()) ? job.getTitle() : "Project";
        return "Project Payment: " + jobTitle;
    }

    private String sanitizeReferenceNumber(String ref) {
        if (ref == null) {
            return null;
        }
        String trimmed = ref.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > MAX_REFERENCE_LENGTH) {
            throw new IllegalArgumentException("Reference number must not exceed " + MAX_REFERENCE_LENGTH + " characters");
        }
        if (trimmed.chars().anyMatch(Character::isISOControl)) {
            throw new IllegalArgumentException("Reference number contains invalid characters");
        }
        return trimmed;
    }

    private String sanitizeReason(String reason) {
        if (reason == null) {
            return null;
        }
        String trimmed = reason.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > MAX_REJECTION_REASON_LENGTH) {
            throw new IllegalArgumentException("Rejection reason must not exceed " + MAX_REJECTION_REASON_LENGTH + " characters");
        }
        return trimmed;
    }

    private void deletePrivateFileQuietly(String key) {
        if (!hasText(key)) {
            return;
        }
        try {
            fileUploadService.deletePrivateFile(key);
        } catch (Exception e) {
            log.warn("Failed to clean up S3 object {}: {}", key, e.getMessage());
        }
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
