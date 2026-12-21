package com.nutzycraft.backend.repository;

import com.nutzycraft.backend.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findByRelatedUser_EmailOrderByDateDesc(String email);

    List<Transaction> findByRelatedUser_Id(Long userId);

    List<Transaction> findByFreelancerIdOrderByDateDesc(Long freelancerId);

    boolean existsByMilestoneIdAndType(Long milestoneId, Transaction.TransactionType type);

    /** All confirmed money received from clients (bank transfer or legacy PayHere) */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type IN ('INBOUND_BANK_TRANSFER', 'INBOUND_PAYHERE') AND t.status = 'RECEIVED'")
    Double calculateTotalRevenue();

    /** Subcontractor payouts awaiting manual bank transfer (PENDING or PROCESSING) */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'OUTBOUND_MANUAL' AND t.status IN ('PENDING', 'PROCESSING')")
    Double calculatePendingPayouts();

    /** All outbound amounts to subcontractors */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'OUTBOUND_MANUAL'")
    Double calculateTotalDebits();

    /** Total confirmed inbound payments made by a specific client */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type IN ('INBOUND_BANK_TRANSFER', 'INBOUND_PAYHERE') AND t.status = 'RECEIVED' AND t.relatedUser.email = :email")
    Double calculateTotalSpentByUser(@Param("email") String email);

    /** Total settled payouts earned by a specific freelancer */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'OUTBOUND_MANUAL' AND t.status = 'SETTLED' AND t.relatedUser.email = :email")
    Double calculateSettledEarningsByUser(@Param("email") String email);

    /** Fetch all pending/processing payouts for the admin finance dashboard */
    List<Transaction> findByTypeAndStatusOrderByDateAsc(Transaction.TransactionType type, Transaction.TransactionStatus status);

    /** Fetch all payouts (any status) for a specific freelancer */
    List<Transaction> findByFreelancerIdAndType(Long freelancerId, Transaction.TransactionType type);
}
