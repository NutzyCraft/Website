package com.nutzycraft.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

public class AdminDTOs {

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AdminFinanceDTO {
        private double totalRevenue;
        private double pendingPayouts;
        private double commissionEarnings;
        private List<AdminTransactionItemDTO> recentTransactions;
        /** Subcontractor payouts queued for manual bank transfer */
        private List<PendingPayoutDTO> pendingPayoutQueue;
        /** Client inbound bank transfers awaiting admin confirmation */
        private List<AdminTransactionItemDTO> pendingInboundPayments;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AdminTransactionItemDTO {
        private Long id;
        private String description;
        private String userName;
        private Double amount;
        private String status;
        private String date;
        /** INBOUND_BANK_TRANSFER or OUTBOUND_MANUAL */
        private String type;
        private Long jobId;
        private Long milestoneId;
        private String referenceNumber;
        private boolean hasProof;
        private String proofUrl;
        private String proofUploadedAt;
        private String reviewedAt;
        private String reviewedByEmail;
        private String rejectionReason;
        private String requestedAt;
        private String settledAt;
        private String settledByEmail;

        public AdminTransactionItemDTO(
                Long id,
                String description,
                String userName,
                Double amount,
                String status,
                String date,
                String type) {
            this(id, description, userName, amount, status, date, type,
                    null, null, null, false, null, null, null, null, null, null, null, null);
        }
    }

    /**
     * Represents a single pending subcontractor payout in the admin queue.
     * Admins use this to see bank details and mark payouts as settled
     * after completing the manual bank transfer.
     */
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class PendingPayoutDTO {
        private Long transactionId;
        private String freelancerName;
        private String freelancerEmail;
        // Bank details for manual transfer
        private String bankName;
        private String bankBranchCode;
        private String bankAccountName;
        private String bankAccountNumber;
        private Double amount;
        private String currency;
        private String milestoneDescription;
        private String queuedAt;
        private String status; // PENDING or PROCESSING (freelancer requested payout)
        private Long jobId;
        private Long milestoneId;
        private String requestedAt;
        private String referenceNumber;
        private boolean hasProof;
        private String proofUrl;

        public PendingPayoutDTO(
                Long transactionId,
                String freelancerName,
                String freelancerEmail,
                String bankName,
                String bankBranchCode,
                String bankAccountName,
                String bankAccountNumber,
                Double amount,
                String currency,
                String milestoneDescription,
                String queuedAt,
                String status) {
            this(transactionId, freelancerName, freelancerEmail, bankName, bankBranchCode,
                    bankAccountName, bankAccountNumber, amount, currency, milestoneDescription,
                    queuedAt, status, null, null, null, null, false, null);
        }
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AdminDisputeDTO {
        private Long id;
        private String clientName;
        private String freelancerName;
        private String issue;
        private String status;
        private String date;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AdminSupportDTO {
        private Long id;
        private String senderName;
        private String role;
        private String subject;
        private String status;
        private String date;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class NotificationDTO {
        private Long id;
        private String title;
        private String message;
        private String type;
        private String date;
        private String link;
        private boolean isRead;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class SystemSettingsDTO {
        private String siteName;
        private String supportEmail;
        private String platformFee;
        private String maintenanceMode;
        private String platformBankName;
        private String platformBankBranch;
        private String platformBankAccountName;
        private String platformBankAccountNumber;
        private String platformBankInstructions;

        public SystemSettingsDTO(
                String siteName,
                String supportEmail,
                String platformFee,
                String maintenanceMode) {
            this(siteName, supportEmail, platformFee, maintenanceMode,
                    "", "", "", "", "");
        }
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class CreateDisputeDTO {
        private String issue;
        private Long freelancerId; // Client creates dispute against freelancer
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class CreateSupportDTO {
        private String subject;
        private String message;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AdminKycDTO {
        private Long freelancerId;
        private Long userId;
        private String freelancerName;
        private String freelancerEmail;
        private String title;
        private String kycStatus;
        private String documentType;
        private String documentNumber;
        private String documentUrl;
        private String submittedAt;
        private String reviewedAt;
        private String rejectionReason;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class RejectKycRequest {
        private String reason;
    }
}
