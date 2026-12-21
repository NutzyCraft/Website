package com.nutzycraft.backend.service;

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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PaymentService {

    public static final String DEFAULT_PLATFORM_FEE_PERCENT = "10";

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

    private void queueSubcontractorPayout(String description, User freelancerUser, double grossAmount, Long milestoneId) {
        if (freelancerUser == null || grossAmount <= 0) {
            return;
        }
        if (milestoneId != null && transactionRepository.existsByMilestoneIdAndType(
                milestoneId, Transaction.TransactionType.OUTBOUND_MANUAL)) {
            return;
        }
        double marginPercentage = getAgencyMarginPercent();
        double agencyMargin = grossAmount * (marginPercentage / 100.0);
        double subcontractorPayout = grossAmount - agencyMargin;

        Freelancer freelancer = freelancerRepository.findByUser_Id(freelancerUser.getId()).orElse(null);

        Transaction payoutTx = new Transaction();
        payoutTx.setDescription(description);
        payoutTx.setRelatedUser(freelancerUser);
        payoutTx.setAmount(subcontractorPayout);
        payoutTx.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payoutTx.setStatus(Transaction.TransactionStatus.PENDING);
        payoutTx.setDate(LocalDateTime.now());
        payoutTx.setMilestoneId(milestoneId);
        if (freelancer != null) {
            payoutTx.setFreelancerId(freelancer.getId());
        }
        transactionRepository.save(payoutTx);
    }

    /**
     * Called when a client completes a job directly. Records a PENDING inbound bank
     * transfer awaiting admin confirmation before queueing the subcontractor payout.
     * Avoids double-counting milestones that already have an inbound payment recorded.
     */
    @Transactional
    public void completeJob(Long jobId) {
        if (jobId == null) {
            throw new IllegalArgumentException("Job ID cannot be null");
        }
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new RuntimeException("Job not found"));

        if (!"IN_PROGRESS".equals(job.getStatus())) {
            throw new RuntimeException("Job must be IN_PROGRESS to complete");
        }

        if (job.getFreelancer() == null) {
            throw new RuntimeException("No freelancer assigned to this job");
        }

        List<Milestone> milestones = milestoneRepository.findByJobId(jobId);
        boolean anyMilestoneAlreadyPaid = milestones.stream()
                .anyMatch(m -> "PAID".equalsIgnoreCase(m.getStatus())
                        || transactionRepository.existsByMilestoneIdAndType(m.getId(), Transaction.TransactionType.INBOUND_BANK_TRANSFER)
                        || transactionRepository.existsByMilestoneIdAndType(m.getId(), Transaction.TransactionType.INBOUND_PAYHERE));

        if (!anyMilestoneAlreadyPaid && job.getBudget() != null && job.getBudget() > 0) {
            double budget = job.getBudget();
            Freelancer freelancer = freelancerRepository.findByUser_Id(job.getFreelancer().getId()).orElse(null);

            Transaction inboundTx = new Transaction();
            inboundTx.setDescription("Project Completion: " + job.getTitle());
            inboundTx.setRelatedUser(job.getClient());
            inboundTx.setAmount(budget);
            inboundTx.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
            inboundTx.setStatus(Transaction.TransactionStatus.PENDING);
            inboundTx.setDate(LocalDateTime.now());
            if (freelancer != null) {
                inboundTx.setFreelancerId(freelancer.getId());
            }
            transactionRepository.save(inboundTx);
        }

        job.setStatus("COMPLETED");
        jobRepository.save(job);
    }

    /**
     * Called by an admin after verifying that a client's bank transfer was received.
     * Transitions INBOUND_BANK_TRANSFER from PENDING → RECEIVED and queues the
     * corresponding OUTBOUND_MANUAL subcontractor payout.
     */
    @Transactional
    public Transaction confirmInboundBankTransfer(Long transactionId) {
        if (transactionId == null) {
            throw new IllegalArgumentException("Transaction ID cannot be null");
        }
        Transaction tx = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new RuntimeException("Transaction not found: " + transactionId));

        if (tx.getType() != Transaction.TransactionType.INBOUND_BANK_TRANSFER) {
            throw new IllegalArgumentException("Only INBOUND_BANK_TRANSFER transactions can be confirmed");
        }
        if (tx.getStatus() == Transaction.TransactionStatus.RECEIVED) {
            throw new IllegalArgumentException("Inbound bank transfer is already confirmed");
        }
        if (tx.getStatus() != Transaction.TransactionStatus.PENDING) {
            throw new IllegalArgumentException("Only PENDING inbound bank transfers can be confirmed");
        }

        tx.setStatus(Transaction.TransactionStatus.RECEIVED);
        Transaction saved = transactionRepository.save(tx);

        User freelancerUser = null;
        String payoutDesc = "Subcontractor Payout: " + (tx.getDescription() != null ? tx.getDescription() : "Project");

        if (tx.getMilestoneId() != null) {
            Milestone milestone = milestoneRepository.findById(tx.getMilestoneId()).orElse(null);
            if (milestone != null) {
                milestone.setStatus("PAID");
                milestoneRepository.save(milestone);
                Job job = milestone.getJob();
                if (job != null && job.getFreelancer() != null) {
                    freelancerUser = job.getFreelancer();
                    payoutDesc = "Subcontractor Payout: " + job.getTitle() + " - " + milestone.getTitle();
                }
            }
        }

        if (freelancerUser == null && tx.getFreelancerId() != null) {
            Freelancer fl = freelancerRepository.findById(tx.getFreelancerId()).orElse(null);
            if (fl != null) {
                freelancerUser = fl.getUser();
            }
        }

        if (freelancerUser != null && tx.getAmount() != null && tx.getAmount() > 0) {
            queueSubcontractorPayout(payoutDesc, freelancerUser, tx.getAmount(), tx.getMilestoneId());
        }

        return saved;
    }

    /**
     * Records a confirmed inbound PayHere payment for a milestone, marks the milestone PAID,
     * and queues the corresponding subcontractor payout transaction.
     */
    @Transactional
    public Transaction recordInboundPayment(String description, User client, double amount, Long milestoneId) {
        if (milestoneId != null && transactionRepository.existsByMilestoneIdAndType(
                milestoneId, Transaction.TransactionType.INBOUND_PAYHERE)) {
            return null;
        }

        User resolvedClient = client;
        User freelancerUser = null;
        String payoutDesc = "Subcontractor Payout: " + description;

        if (milestoneId != null) {
            Milestone milestone = milestoneRepository.findById(milestoneId).orElse(null);
            if (milestone != null) {
                milestone.setStatus("PAID");
                milestoneRepository.save(milestone);
                Job job = milestone.getJob();
                if (job != null) {
                    if (resolvedClient == null) {
                        resolvedClient = job.getClient();
                    }
                    freelancerUser = job.getFreelancer();
                    payoutDesc = "Subcontractor Payout: " + job.getTitle() + " - " + milestone.getTitle();
                }
            }
        }

        Transaction tx = new Transaction();
        tx.setDescription(description);
        tx.setRelatedUser(resolvedClient);
        tx.setAmount(amount);
        tx.setType(Transaction.TransactionType.INBOUND_PAYHERE);
        tx.setStatus(Transaction.TransactionStatus.RECEIVED);
        tx.setDate(LocalDateTime.now());
        tx.setMilestoneId(milestoneId);
        Transaction saved = transactionRepository.save(tx);

        if (freelancerUser != null) {
            queueSubcontractorPayout(payoutDesc, freelancerUser, amount, milestoneId);
        }

        return saved;
    }
}
