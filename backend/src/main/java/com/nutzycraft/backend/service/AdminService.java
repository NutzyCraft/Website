package com.nutzycraft.backend.service;

import com.nutzycraft.backend.dto.AdminJobDTO;
import com.nutzycraft.backend.dto.AdminUserDTO;
import com.nutzycraft.backend.dto.DashboardStatsDTO;
import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Transaction;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private com.nutzycraft.backend.repository.TransactionRepository transactionRepository;

    @Autowired
    private com.nutzycraft.backend.repository.DisputeRepository disputeRepository;

    @Autowired
    private com.nutzycraft.backend.repository.SupportMessageRepository supportMessageRepository;

    @Autowired
    private com.nutzycraft.backend.repository.SystemSettingRepository systemSettingRepository;

    @Autowired
    private com.nutzycraft.backend.repository.NotificationRepository notificationRepository;

    @Autowired
    private FreelancerRepository freelancerRepository;
    
    @Autowired
    private UserDeletionService userDeletionService;

    @Autowired
    private FileUploadService fileUploadService;

    @Autowired
    private PaymentService paymentService;

    @Autowired(required = false)
    private NotificationService notificationService;

    @Autowired(required = false)
    private EmailNotificationService emailNotificationService;

    @org.springframework.beans.factory.annotation.Value("${app.admin.email:nutzycraft@gmail.com}")
    private String adminEmail;

    private org.springframework.data.domain.Pageable boundedPage(int page, int size, String sortBy) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(200, Math.max(1, size));
        return org.springframework.data.domain.PageRequest.of(
                safePage,
                safeSize,
                org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, sortBy));
    }

    public DashboardStatsDTO getDashboardStats() {
        long totalUsers = userRepository.count();
        long activeJobs = jobRepository.countByStatus("IN_PROGRESS");
        Double revenue = transactionRepository.calculateTotalRevenue();
        if (revenue == null) {
            revenue = jobRepository.sumBudgetByStatus("COMPLETED");
        }
        long openDisputes = disputeRepository.countByStatus(com.nutzycraft.backend.entity.Dispute.DisputeStatus.OPEN);

        // Fetch recent users (limit 5)
        List<AdminUserDTO> recentUsers = userRepository.findAll(
                org.springframework.data.domain.PageRequest.of(0, 5, org.springframework.data.domain.Sort
                        .by(org.springframework.data.domain.Sort.Direction.DESC, "id")) // approximate 'joinedAt' by ID
                                                                                        // desc
        ).stream().map(this::convertToUserDTO).collect(Collectors.toList());

        // Fetch recent activities (notifications)
        List<com.nutzycraft.backend.dto.AdminDTOs.NotificationDTO> recentActivities = getNotifications().stream()
                .limit(10).collect(Collectors.toList());

        long pendingKycCount = freelancerRepository.countByKycStatusIgnoreCase(Freelancer.KYC_PENDING);

        return new DashboardStatsDTO(
                totalUsers,
                activeJobs,
                revenue != null ? revenue : 0.0,
                openDisputes,
                pendingKycCount,
                recentUsers,
                recentActivities);
    }

    public List<AdminUserDTO> getAllUsers() {
        return getAllUsers(0, 100);
    }

    public List<AdminUserDTO> getAllUsers(int page, int size) {
        return userRepository.findAll(boundedPage(page, size, "id")).getContent().stream()
                .map(this::convertToUserDTO)
                .collect(Collectors.toList());
    }

    public List<AdminJobDTO> getAllJobs() {
        return getAllJobs(0, 100);
    }

    public List<AdminJobDTO> getAllJobs(int page, int size) {
        return jobRepository.findAll(boundedPage(page, size, "id")).getContent().stream()
                .map(this::convertToJobDTO)
                .collect(Collectors.toList());
    }

    public void updateUserStatus(Long userId, boolean active) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID cannot be null");
        }
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        user.setActive(active);
        userRepository.save(user);

        if (emailNotificationService != null && user.getEmail() != null && !user.getEmail().isBlank()) {
            String statusLabel = active ? "Reactivated" : "Suspended";
            String statusMessage = active
                    ? "Your NutzyCraft account has been reactivated. You can now sign in and continue using the platform."
                    : "Your NutzyCraft account has been suspended by an administrator. If you believe this was a mistake, please reach out to our support team.";
            emailNotificationService.sendTemplateEmail(
                    user.getEmail(),
                    "account-status-changed",
                    Map.of(
                            "recipient_name", user.getDisplayName(),
                            "status_label", statusLabel,
                            "status_message", statusMessage
                    )
            );
        }
    }

    private AdminUserDTO convertToUserDTO(User user) {
        return new AdminUserDTO(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole() != null ? user.getRole().name() : "UNKNOWN",
                user.getCreatedAt() != null ? user.getCreatedAt() : java.time.LocalDateTime.now(),
                user.isAccountActive());
    }

    private AdminJobDTO convertToJobDTO(Job job) {
        return new AdminJobDTO(
                job.getId(),
                job.getTitle(),
                job.getClient() != null ? job.getClient().getDisplayName() : "Unknown",
                job.getFreelancer() != null ? job.getFreelancer().getDisplayName() : "Not Assigned",
                job.getBudget(),
                job.getStatus(),
                job.getClient() != null ? job.getClient().getId() : null,
                job.getFreelancer() != null ? job.getFreelancer().getId() : null);
    }

    public com.nutzycraft.backend.dto.AdminDTOs.AdminFinanceDTO getFinanceStats() {
        Double totalRevenue = transactionRepository.calculateTotalRevenue();
        Double pendingPayouts = transactionRepository.calculatePendingPayouts();
        double revenue = totalRevenue != null ? totalRevenue : 0.0;
        double pending = pendingPayouts != null ? pendingPayouts : 0.0;
        Double totalDebits = transactionRepository.calculateTotalDebits();
        double debits = totalDebits != null ? totalDebits : 0.0;

        // Net Margin: money received from clients minus what we owe subcontractors
        double commission = revenue - debits;

        java.util.List<com.nutzycraft.backend.entity.Transaction> transactions = transactionRepository.findAll(
                org.springframework.data.domain.PageRequest.of(
                        0, 200, org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "date")))
                .getContent();

        java.util.List<com.nutzycraft.backend.dto.AdminDTOs.AdminTransactionItemDTO> transactionDTOs = transactions
                .stream()
                .map(this::convertToTransactionDTO)
                .collect(java.util.stream.Collectors.toList());

        // Build pending payout queue
        java.util.List<com.nutzycraft.backend.dto.AdminDTOs.PendingPayoutDTO> payoutQueue = getPendingPayouts();

        // Build pending inbound bank transfers queue (proof-submitted items first, oldest first)
        java.util.List<com.nutzycraft.backend.dto.AdminDTOs.AdminTransactionItemDTO> pendingInboundPayments =
                transactionRepository.findByTypeAndStatusOrderByDateAsc(
                                Transaction.TransactionType.INBOUND_BANK_TRANSFER,
                                Transaction.TransactionStatus.PENDING)
                        .stream()
                        .sorted((a, b) -> {
                            boolean hasA = a.getProofKey() != null && !a.getProofKey().isBlank();
                            boolean hasB = b.getProofKey() != null && !b.getProofKey().isBlank();
                            return Boolean.compare(hasB, hasA);
                        })
                        .map(this::convertToTransactionDTO)
                        .collect(java.util.stream.Collectors.toList());

        return new com.nutzycraft.backend.dto.AdminDTOs.AdminFinanceDTO(
                revenue, pending, commission, transactionDTOs, payoutQueue, pendingInboundPayments);
    }

    public void confirmInboundPayment(Long transactionId) {
        confirmInboundPayment(transactionId, null);
    }

    public void confirmInboundPayment(Long transactionId, String reviewerEmail) {
        paymentService.confirmInboundBankTransfer(transactionId, reviewerEmail);
    }

    public void rejectInboundPayment(Long transactionId, String reason, String reviewerEmail) {
        paymentService.rejectInboundBankTransfer(transactionId, reason, reviewerEmail);
    }

    public java.util.List<com.nutzycraft.backend.dto.AdminDTOs.AdminDisputeDTO> getAllDisputes() {
        return getAllDisputes(0, 100);
    }

    public java.util.List<com.nutzycraft.backend.dto.AdminDTOs.AdminDisputeDTO> getAllDisputes(int page, int size) {
        return disputeRepository.findAll(boundedPage(page, size, "id")).getContent().stream()
                .map(this::convertToDisputeDTO)
                .collect(java.util.stream.Collectors.toList());
    }

    public java.util.List<com.nutzycraft.backend.dto.AdminDTOs.AdminSupportDTO> getAllSupportMessages() {
        return getAllSupportMessages(0, 100);
    }

    public java.util.List<com.nutzycraft.backend.dto.AdminDTOs.AdminSupportDTO> getAllSupportMessages(int page, int size) {
        return supportMessageRepository.findAll(boundedPage(page, size, "id")).getContent().stream()
                .map(this::convertToSupportDTO)
                .collect(java.util.stream.Collectors.toList());
    }

    public com.nutzycraft.backend.dto.AdminDTOs.SystemSettingsDTO getSystemSettings() {
        String siteName = getSettingValue("site_name", "Nutzy Craft");
        String supportEmail = getSettingValue("support_email", "support@nutzy.com");
        String platformFee = getSettingValue("platform_fee", PaymentService.DEFAULT_PLATFORM_FEE_PERCENT);
        String maintenanceMode = getSettingValue("maintenance_mode", "off");
        String bankName = getSettingValue(PaymentService.SETTING_BANK_NAME, "");
        String bankBranch = getSettingValue(PaymentService.SETTING_BANK_BRANCH, "");
        String bankAccountName = getSettingValue(PaymentService.SETTING_BANK_ACCOUNT_NAME, "");
        String bankAccountNumber = getSettingValue(PaymentService.SETTING_BANK_ACCOUNT_NUMBER, "");
        String bankInstructions = getSettingValue(PaymentService.SETTING_BANK_INSTRUCTIONS, "");

        return new com.nutzycraft.backend.dto.AdminDTOs.SystemSettingsDTO(
                siteName, supportEmail, platformFee, maintenanceMode,
                bankName, bankBranch, bankAccountName, bankAccountNumber, bankInstructions);
    }

    public void updateSystemSettings(com.nutzycraft.backend.dto.AdminDTOs.SystemSettingsDTO settings) {
        saveSettingIfPresent("site_name", settings.getSiteName());
        saveSettingIfPresent("support_email", settings.getSupportEmail());
        saveSettingIfPresent("platform_fee", settings.getPlatformFee());
        saveSettingIfPresent("maintenance_mode", settings.getMaintenanceMode());
        saveSettingIfPresent(PaymentService.SETTING_BANK_NAME, settings.getPlatformBankName());
        saveSettingIfPresent(PaymentService.SETTING_BANK_BRANCH, settings.getPlatformBankBranch());
        saveSettingIfPresent(PaymentService.SETTING_BANK_ACCOUNT_NAME, settings.getPlatformBankAccountName());
        saveSettingIfPresent(PaymentService.SETTING_BANK_ACCOUNT_NUMBER, settings.getPlatformBankAccountNumber());
        saveSettingIfPresent(PaymentService.SETTING_BANK_INSTRUCTIONS, settings.getPlatformBankInstructions());
    }

    public java.util.List<com.nutzycraft.backend.dto.AdminDTOs.NotificationDTO> getNotifications() {
        if (adminEmail == null || adminEmail.isBlank()) {
            return java.util.Collections.emptyList();
        }
        return notificationRepository.findTop50ByRecipientEmailOrderByCreatedAtDesc(adminEmail.trim()).stream()
                .map(n -> new com.nutzycraft.backend.dto.AdminDTOs.NotificationDTO(
                        n.getId(), n.getTitle(), n.getMessage(), n.getType(), formatDate(n.getCreatedAt()), n.getLink(),
                        n.isRead()))
                .collect(java.util.stream.Collectors.toList());
    }

    public void resolveDispute(Long id) {
        if (id == null)
            return;
        com.nutzycraft.backend.entity.Dispute d = disputeRepository.findById(id).orElseThrow();
        d.setStatus(com.nutzycraft.backend.entity.Dispute.DisputeStatus.RESOLVED);
        disputeRepository.save(d);

        if (notificationService != null) {
            String issueSummary = (d.getIssue() != null && !d.getIssue().isBlank())
                    ? d.getIssue()
                    : "Your reported dispute";
            if (d.getClient() != null) {
                notificationService.notifyUser(
                        d.getClient(),
                        "Dispute Resolved",
                        "Your dispute has been marked as resolved by an administrator.",
                        "SUCCESS",
                        "/client/support",
                        "dispute-resolved",
                        Map.of(
                                "recipient_name", d.getClient().getDisplayName(),
                                "issue", issueSummary
                        )
                );
            }
            if (d.getFreelancer() != null) {
                notificationService.notifyUser(
                        d.getFreelancer(),
                        "Dispute Resolved",
                        "A dispute involving your project has been marked as resolved by an administrator.",
                        "SUCCESS",
                        "/freelancer/support",
                        "dispute-resolved",
                        Map.of(
                                "recipient_name", d.getFreelancer().getDisplayName(),
                                "issue", issueSummary
                        )
                );
            }
        }
    }

    public void resolveSupportMessage(Long id) {
        if (id == null)
            return;
        com.nutzycraft.backend.entity.SupportMessage s = supportMessageRepository.findById(id).orElseThrow();
        s.setStatus(com.nutzycraft.backend.entity.SupportMessage.SupportStatus.RESOLVED);
        supportMessageRepository.save(s);

        if (notificationService != null && s.getSender() != null) {
            String subjectText = (s.getSubject() != null && !s.getSubject().isBlank())
                    ? s.getSubject()
                    : "your support inquiry";
            String supportLink = s.getSender().getRole() == User.Role.FREELANCER
                    ? "/freelancer/support"
                    : "/client/support";
            notificationService.notifyUser(
                    s.getSender(),
                    "Support Ticket Resolved",
                    "Your support request \"" + subjectText + "\" has been resolved.",
                    "SUCCESS",
                    supportLink,
                    "support-ticket-resolved",
                    Map.of(
                            "recipient_name", s.getSender().getDisplayName(),
                            "subject", subjectText
                    )
            );
        }
    }

    private String getSettingValue(String key, String defaultValue) {
        if (key == null)
            return defaultValue;
        return systemSettingRepository.findById(key)
                .map(com.nutzycraft.backend.entity.SystemSetting::getValue)
                .orElse(defaultValue);
    }

    private void saveSettingIfPresent(String key, String value) {
        if (value == null) {
            return;
        }
        com.nutzycraft.backend.entity.SystemSetting setting = new com.nutzycraft.backend.entity.SystemSetting();
        setting.setKey(key);
        setting.setValue(value.trim());
        systemSettingRepository.save(setting);
    }

    private com.nutzycraft.backend.dto.AdminDTOs.AdminTransactionItemDTO convertToTransactionDTO(
            com.nutzycraft.backend.entity.Transaction t) {
        boolean hasProof = t.getProofKey() != null && !t.getProofKey().isBlank();
        String proofUrl = hasProof ? paymentService.generateProofUrlSafe(t) : null;
        return new com.nutzycraft.backend.dto.AdminDTOs.AdminTransactionItemDTO(
                t.getId(),
                t.getDescription(),
                t.getRelatedUser() != null ? t.getRelatedUser().getDisplayName() : "System",
                t.getAmount(),
                t.getStatus().name(),
                formatDate(t.getDate()),
                t.getType().name(), // INBOUND_BANK_TRANSFER or OUTBOUND_MANUAL
                t.getJobId(),
                t.getMilestoneId(),
                t.getReferenceNumber(),
                hasProof,
                proofUrl,
                formatDateTimeIso(t.getProofUploadedAt()),
                formatDateTimeIso(t.getReviewedAt()),
                t.getReviewedByEmail(),
                t.getRejectionReason(),
                formatDateTimeIso(t.getRequestedAt()),
                formatDateTimeIso(t.getSettledAt()),
                t.getSettledByEmail());
    }

    /**
     * Returns all pending (PENDING or PROCESSING) subcontractor payouts for the admin queue.
     * Enriches each with the freelancer's bank account details.
     */
    public java.util.List<com.nutzycraft.backend.dto.AdminDTOs.PendingPayoutDTO> getPendingPayouts() {
        // Fetch PENDING payouts
        java.util.List<com.nutzycraft.backend.entity.Transaction> pending =
                transactionRepository.findByTypeAndStatusOrderByDateAsc(
                        com.nutzycraft.backend.entity.Transaction.TransactionType.OUTBOUND_MANUAL,
                        com.nutzycraft.backend.entity.Transaction.TransactionStatus.PENDING);
        // Fetch PROCESSING payouts (freelancer requested payout)
        java.util.List<com.nutzycraft.backend.entity.Transaction> processing =
                transactionRepository.findByTypeAndStatusOrderByDateAsc(
                        com.nutzycraft.backend.entity.Transaction.TransactionType.OUTBOUND_MANUAL,
                        com.nutzycraft.backend.entity.Transaction.TransactionStatus.PROCESSING);

        java.util.List<com.nutzycraft.backend.entity.Transaction> allQueued = new java.util.ArrayList<>();
        allQueued.addAll(processing); // Show PROCESSING first (freelancer requested)
        allQueued.addAll(pending);

        java.util.Set<Long> freelancerIds = allQueued.stream()
                .map(com.nutzycraft.backend.entity.Transaction::getFreelancerId)
                .filter(java.util.Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());
        Map<Long, Freelancer> freelancersById = freelancerRepository.findAllById(freelancerIds).stream()
                .collect(java.util.stream.Collectors.toMap(Freelancer::getId, f -> f));

        return allQueued.stream().map(t -> {
            Freelancer fl = t.getFreelancerId() != null
                    ? freelancersById.get(t.getFreelancerId())
                    : null;

            String bankName = fl != null && fl.getBankName() != null ? fl.getBankName() : "Not Provided";
            String branchCode = fl != null && fl.getBankBranchCode() != null ? fl.getBankBranchCode() : "—";
            String accountName = fl != null && fl.getBankAccountName() != null ? fl.getBankAccountName() : "Not Provided";
            String accountNumber = fl != null && fl.getBankAccountNumber() != null ? fl.getBankAccountNumber() : "Not Provided";

            String freelancerName = t.getRelatedUser() != null ? t.getRelatedUser().getDisplayName() : "Unknown";
            String freelancerEmail = t.getRelatedUser() != null ? t.getRelatedUser().getEmail() : "";

            boolean hasProof = t.getProofKey() != null && !t.getProofKey().isBlank();
            String proofUrl = hasProof ? paymentService.generateProofUrlSafe(t) : null;

            return new com.nutzycraft.backend.dto.AdminDTOs.PendingPayoutDTO(
                    t.getId(), freelancerName, freelancerEmail,
                    bankName, branchCode, accountName, accountNumber,
                    t.getAmount(), "LKR",
                    t.getDescription(),
                    formatDate(t.getDate()),
                    t.getStatus().name(),
                    t.getJobId(),
                    t.getMilestoneId(),
                    formatDateTimeIso(t.getRequestedAt()),
                    t.getReferenceNumber(),
                    hasProof,
                    proofUrl);
        }).collect(java.util.stream.Collectors.toList());
    }

    /**
     * Admin marks a manual bank transfer payout as complete with a required transfer slip proof.
     */
    public com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO markPayoutSettled(
            Long transactionId,
            org.springframework.web.multipart.MultipartFile proof,
            String referenceNumber,
            String settledByEmail) {
        return paymentService.settlePayout(transactionId, proof, referenceNumber, settledByEmail);
    }

    public com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO uploadPayoutProof(
            Long transactionId,
            org.springframework.web.multipart.MultipartFile proof,
            String referenceNumber) {
        return paymentService.uploadPayoutProof(transactionId, proof, referenceNumber);
    }

    /**
     * Called when a freelancer clicks "Request Payout" on their earnings page.
     * Transitions the payout from PENDING → PROCESSING and notifies admin.
     */
    public com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO createPayoutRequest(
            Long transactionId, String freelancerEmail) {
        return paymentService.requestPayout(transactionId, freelancerEmail);
    }

    private com.nutzycraft.backend.dto.AdminDTOs.AdminDisputeDTO convertToDisputeDTO(
            com.nutzycraft.backend.entity.Dispute d) {
        return new com.nutzycraft.backend.dto.AdminDTOs.AdminDisputeDTO(
                d.getId(),
                d.getClient() != null ? d.getClient().getDisplayName() : "Unknown",
                d.getFreelancer() != null ? d.getFreelancer().getDisplayName() : "Unknown",
                d.getIssue(),
                d.getStatus().name(),
                formatDate(d.getCreatedAt()));
    }

    private com.nutzycraft.backend.dto.AdminDTOs.AdminSupportDTO convertToSupportDTO(
            com.nutzycraft.backend.entity.SupportMessage s) {
        return new com.nutzycraft.backend.dto.AdminDTOs.AdminSupportDTO(
                s.getId(),
                s.getSender() != null ? s.getSender().getDisplayName() : "Guest",
                s.getSender() != null && s.getSender().getRole() != null ? s.getSender().getRole().name() : "GUEST",
                s.getSubject(),
                s.getStatus().name(),
                formatDate(s.getCreatedAt()));
    }

    private String formatDate(java.time.LocalDateTime date) {
        if (date == null)
            return "";
        return date.format(java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy"));
    }

    private String formatDateTimeIso(java.time.LocalDateTime date) {
        return date != null ? date.toString() : null;
    }
    
    /**
     * Get all soft-deleted users with details
     */
    public List<Map<String, Object>> getDeletedUsers() {
        List<User> deletedUsers = userRepository.findAllDeleted();
        LocalDateTime now = LocalDateTime.now();
        
        return deletedUsers.stream().map(user -> {
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", user.getId());
            userMap.put("email", user.getEmail());
            userMap.put("fullName", user.getFullName());
            userMap.put("role", user.getRole().name());
            userMap.put("deletedAt", user.getDeletedAt());
            
            if (user.getDeletedAt() != null) {
                long daysSinceDeletion = ChronoUnit.DAYS.between(user.getDeletedAt(), now);
                userMap.put("daysSinceDeletion", daysSinceDeletion);
            } else {
                userMap.put("daysSinceDeletion", 0);
            }
            
            return userMap;
        }).collect(Collectors.toList());
    }
    
    /**
     * Restore a soft-deleted user account
     */
    @Transactional
    public void restoreUser(@NonNull Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
                
        if (!user.isDeleted()) {
            throw new RuntimeException("User is not deleted");
        }
        
        user.setDeleted(false);
        user.setDeletedAt(null);
        userRepository.save(user);

        if (emailNotificationService != null && user.getEmail() != null && !user.getEmail().isBlank()) {
            emailNotificationService.sendTemplateEmail(
                    user.getEmail(),
                    "account-status-changed",
                    Map.of(
                            "recipient_name", user.getDisplayName(),
                            "status_label", "Restored",
                            "status_message", "Your NutzyCraft account has been restored by an administrator. You can now sign in and use the platform again."
                    )
            );
        }
    }
    
    /**
     * Permanently delete a user account
     */
    @Transactional
    public void permanentlyDeleteUser(@NonNull Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
                
        if (!user.isDeleted()) {
            throw new RuntimeException("User must be soft-deleted first");
        }
        
        // Call the permanent deletion service
        userDeletionService.permanentlyDeleteUserAccount(user.getEmail());
    }

    // ─── Identity Verification (KYC) Management ──────────────────────────────

    public List<com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO> getKycSubmissions(String statusFilter) {
        List<Freelancer> submitted = freelancerRepository
                .findByKycStatusIsNotNullAndKycStatusNotIgnoreCase(Freelancer.KYC_NOT_SUBMITTED);

        String normalizedFilter = (statusFilter != null && !statusFilter.isBlank()
                && !"ALL".equalsIgnoreCase(statusFilter))
                ? statusFilter.trim().toUpperCase()
                : null;

        return submitted.stream()
                .filter(f -> normalizedFilter == null || normalizedFilter.equals(f.getEffectiveKycStatus()))
                .sorted((a, b) -> {
                    int rankA = Freelancer.KYC_PENDING.equals(a.getEffectiveKycStatus()) ? 0 : 1;
                    int rankB = Freelancer.KYC_PENDING.equals(b.getEffectiveKycStatus()) ? 0 : 1;
                    if (rankA != rankB) {
                        return Integer.compare(rankA, rankB);
                    }
                    LocalDateTime timeA = a.getKycSubmittedAt();
                    LocalDateTime timeB = b.getKycSubmittedAt();
                    if (timeA == null && timeB == null) return 0;
                    if (timeA == null) return 1;
                    if (timeB == null) return -1;
                    return timeB.compareTo(timeA);
                })
                .map(this::convertToAdminKycDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO approveKyc(@NonNull Long freelancerId) {
        Freelancer freelancer = freelancerRepository.findById(freelancerId)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Freelancer not found"));

        if (Freelancer.KYC_NOT_SUBMITTED.equals(freelancer.getEffectiveKycStatus())) {
            throw new IllegalArgumentException("This freelancer has not submitted KYC documents yet.");
        }

        freelancer.setKycStatus(Freelancer.KYC_APPROVED);
        freelancer.setKycReviewedAt(LocalDateTime.now());
        freelancer.setKycRejectionReason(null);
        freelancer.setKycBannerDismissed(false);
        Freelancer saved = freelancerRepository.save(freelancer);

        if (saved.getUser() != null) {
            com.nutzycraft.backend.entity.Notification notification = new com.nutzycraft.backend.entity.Notification();
            notification.setRecipient(saved.getUser());
            notification.setTitle("Identity Verified!");
            notification.setMessage("Your identity verification has been approved. Your profile is now public and you can apply for jobs and submit proposals.");
            notification.setType("SUCCESS");
            notification.setLink("/freelancer/dashboard");
            notificationRepository.save(notification);

            if (emailNotificationService != null && saved.getUser().getEmail() != null && !saved.getUser().getEmail().isBlank()) {
                emailNotificationService.sendTemplateEmail(
                        saved.getUser().getEmail(),
                        "kyc-approved-freelancer",
                        Map.of("freelancer_name", saved.getUser().getDisplayName())
                );
            }
        }

        return convertToAdminKycDTO(saved);
    }

    @Transactional
    public com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO rejectKyc(@NonNull Long freelancerId, String reason) {
        Freelancer freelancer = freelancerRepository.findById(freelancerId)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Freelancer not found"));

        if (Freelancer.KYC_NOT_SUBMITTED.equals(freelancer.getEffectiveKycStatus())) {
            throw new IllegalArgumentException("This freelancer has not submitted KYC documents yet.");
        }

        String cleanedReason = (reason != null && !reason.isBlank()) ? reason.trim() : null;
        freelancer.setKycStatus(Freelancer.KYC_REJECTED);
        freelancer.setKycReviewedAt(LocalDateTime.now());
        freelancer.setKycRejectionReason(cleanedReason);
        Freelancer saved = freelancerRepository.save(freelancer);

        if (saved.getUser() != null) {
            com.nutzycraft.backend.entity.Notification notification = new com.nutzycraft.backend.entity.Notification();
            notification.setRecipient(saved.getUser());
            notification.setTitle("Identity Verification Needs Update");
            notification.setMessage(cleanedReason != null
                    ? "Your identity verification was not approved: " + cleanedReason + ". Please resubmit your document."
                    : "Your identity verification was not approved. Please resubmit a clear copy of your government ID.");
            notification.setType("WARNING");
            notification.setLink("/freelancer/verify-identity");
            notificationRepository.save(notification);

            if (emailNotificationService != null && saved.getUser().getEmail() != null && !saved.getUser().getEmail().isBlank()) {
                String emailReason = cleanedReason != null
                        ? cleanedReason
                        : "Please upload a clear, readable photo of your government-issued ID.";
                emailNotificationService.sendTemplateEmail(
                        saved.getUser().getEmail(),
                        "kyc-rejected-freelancer",
                        Map.of(
                                "freelancer_name", saved.getUser().getDisplayName(),
                                "reason", emailReason
                        )
                );
            }
        }

        return convertToAdminKycDTO(saved);
    }

    private com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO convertToAdminKycDTO(Freelancer f) {
        String documentUrl = null;
        if (f.getKycDocumentKey() != null && !f.getKycDocumentKey().isBlank()) {
            try {
                documentUrl = fileUploadService.generatePresignedGetUrl(f.getKycDocumentKey());
            } catch (Exception e) {
                documentUrl = null;
            }
        }
        User u = f.getUser();
        return new com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO(
                f.getId(),
                u != null ? u.getId() : null,
                u != null ? u.getFullName() : "Freelancer",
                u != null ? u.getEmail() : null,
                f.getTitle(),
                f.getEffectiveKycStatus(),
                f.getKycDocumentType(),
                f.getKycDocumentNumber(),
                documentUrl,
                f.getKycSubmittedAt() != null ? f.getKycSubmittedAt().toString() : null,
                f.getKycReviewedAt() != null ? f.getKycReviewedAt().toString() : null,
                f.getKycRejectionReason()
        );
    }
}
