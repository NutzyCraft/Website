package com.nutzycraft.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public class PaymentDTOs {

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class PlatformBankDetailsDTO {
        private String bankName;
        private String branch;
        private String accountName;
        private String accountNumber;
        private String instructions;
        private String currency;
    }

    /**
     * Public-safe transaction projection (never exposes raw User entities or S3 keys).
     * Core field names match the legacy Transaction JSON shape for frontend compatibility.
     */
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class TransactionDTO {
        private Long id;
        private String description;
        private Double amount;
        private String type;
        private String status;
        private LocalDateTime date;
        private Long jobId;
        private Long milestoneId;
        private Long freelancerId;
        private String referenceNumber;
        private boolean hasProof;
        private String proofUrl;
        private LocalDateTime proofUploadedAt;
        private LocalDateTime reviewedAt;
        private String rejectionReason;
        private LocalDateTime requestedAt;
        private LocalDateTime settledAt;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ProofUrlDTO {
        private Long transactionId;
        private String downloadUrl;
        private int expiresInMinutes;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MilestonePaymentStatusDTO {
        private Long milestoneId;
        private String title;
        private Double amount;
        private String milestoneStatus;
        /** UNPAID | PENDING_APPROVAL | REJECTED | PAID */
        private String paymentStatus;
        private Long inboundTransactionId;
        private String inboundStatus;
        private String referenceNumber;
        private boolean hasProof;
        /** Presigned URL for client's inbound slip (only populated for CLIENT / ADMIN) */
        private String proofUrl;
        private String rejectionReason;
        private LocalDateTime reviewedAt;
        /** Payout fields only populated for FREELANCER / ADMIN */
        private Long payoutTransactionId;
        private String payoutStatus;
        private Double payoutAmount;
        private boolean hasPayoutProof;
        private String payoutProofUrl;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class JobPaymentSummaryDTO {
        private Long jobId;
        private String jobTitle;
        private Double jobBudget;
        private String jobStatus;
        /** UNPAID | PENDING_APPROVAL | REJECTED | PAID */
        private String jobPaymentStatus;
        private TransactionDTO jobInboundTransaction;
        private TransactionDTO jobPayoutTransaction;
        private List<MilestonePaymentStatusDTO> milestones;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class RejectInboundRequest {
        private String reason;
    }
}
