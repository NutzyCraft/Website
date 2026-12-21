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
    private User relatedUser; // The user involved in the transaction

    private Double amount;

    /**
     * INBOUND_BANK_TRANSFER - A client payment via manual bank transfer (money IN to NutzyCraft)
     * INBOUND_PAYHERE       - Legacy PayHere inbound payment (kept for backwards compatibility)
     * OUTBOUND_MANUAL       - A manual bank transfer from NutzyCraft to a subcontractor (money OUT)
     */
    @Enumerated(EnumType.STRING)
    private TransactionType type;

    /**
     * PENDING    - Inbound bank transfer awaiting admin confirmation, or payout queued awaiting admin transfer
     * PROCESSING - Freelancer requested payout, admin action required
     * SETTLED    - Admin has confirmed the outbound bank transfer to the subcontractor is complete
     * RECEIVED   - Admin has confirmed the inbound client payment was received
     */
    @Enumerated(EnumType.STRING)
    private TransactionStatus status;

    private LocalDateTime date;

    /** Links a transaction to its source milestone */
    private Long milestoneId;

    /** Links a transaction to the specific freelancer subcontractor */
    private Long freelancerId;

    public enum TransactionType {
        INBOUND_BANK_TRANSFER,
        INBOUND_PAYHERE,
        OUTBOUND_MANUAL
    }

    public enum TransactionStatus {
        PENDING,
        PROCESSING,
        SETTLED,
        RECEIVED
    }
}
