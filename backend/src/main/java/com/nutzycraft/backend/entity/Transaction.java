package com.nutzycraft.backend.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "transactions")
public class Transaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String description; // E.g., "Milestone Payment: Homepage Design"

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User relatedUser; // Client for INBOUND_BANK_TRANSFER, Freelancer for OUTBOUND_MANUAL

    private Double amount;

    /**
     * INBOUND_BANK_TRANSFER - A client payment via manual bank transfer (money IN to NutzyCraft)
     * OUTBOUND_MANUAL       - A manual bank transfer from NutzyCraft to a subcontractor (money OUT)
     */
    @Enumerated(EnumType.STRING)
    private TransactionType type;

    /**
     * PENDING    - Inbound bank transfer awaiting admin confirmation, or payout queued awaiting admin transfer
     * PROCESSING - Freelancer requested payout, admin action required
     * SETTLED    - Admin has confirmed the outbound bank transfer to the subcontractor is complete
     * RECEIVED   - Admin has confirmed the inbound client payment was received
     * REJECTED   - Admin rejected an inbound bank transfer proof; client must resubmit
     */
    @Enumerated(EnumType.STRING)
    private TransactionStatus status;

    private LocalDateTime date;

    /** Links a transaction to its source job (both milestone-level and whole-job payments) */
    @Column(name = "job_id")
    private Long jobId;

    /** Links a transaction to its source milestone (nullable for whole-job payments) */
    @Column(name = "milestone_id")
    private Long milestoneId;

    /** Links a transaction to the specific freelancer subcontractor */
    @Column(name = "freelancer_id")
    private Long freelancerId;

    // ─── Manual Bank Transfer Proof & Audit Fields ───────────────────────────

    /** Optional bank transfer reference / receipt number */
    @Column(name = "reference_number", length = 100)
    private String referenceNumber;

    /** Private S3 object key for client deposit slip (INBOUND) or admin transfer slip (OUTBOUND) */
    @Column(name = "proof_key", columnDefinition = "TEXT")
    private String proofKey;

    /** Server-verified MIME type of the uploaded proof file */
    @Column(name = "proof_content_type", length = 100)
    private String proofContentType;

    @Column(name = "proof_uploaded_at")
    private LocalDateTime proofUploadedAt;

    /** When an admin approved or rejected an inbound transfer */
    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    /** Email of the admin who approved or rejected an inbound transfer */
    @Column(name = "reviewed_by_email")
    private String reviewedByEmail;

    /** Reason provided by an admin when rejecting an inbound transfer proof */
    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    /** When a freelancer requested the outbound payout */
    @Column(name = "requested_at")
    private LocalDateTime requestedAt;

    /** When an admin settled the outbound payout */
    @Column(name = "settled_at")
    private LocalDateTime settledAt;

    /** Email of the admin who settled the outbound payout */
    @Column(name = "settled_by_email")
    private String settledByEmail;

    public enum TransactionType {
        INBOUND_BANK_TRANSFER,
        OUTBOUND_MANUAL
    }

    public enum TransactionStatus {
        PENDING,
        PROCESSING,
        SETTLED,
        RECEIVED,
        REJECTED
    }
}
