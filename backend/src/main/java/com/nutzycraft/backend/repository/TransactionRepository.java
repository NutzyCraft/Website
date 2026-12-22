package com.nutzycraft.backend.repository;

import com.nutzycraft.backend.entity.Transaction;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Transaction t WHERE t.id = :id")
    Optional<Transaction> findByIdForUpdate(@Param("id") Long id);

    List<Transaction> findByRelatedUser_EmailOrderByDateDesc(String email);

    List<Transaction> findByRelatedUser_Id(Long userId);

    List<Transaction> findByFreelancerIdOrderByDateDesc(Long freelancerId);

    List<Transaction> findByJobIdOrderByDateDesc(Long jobId);

    List<Transaction> findByMilestoneIdOrderByDateDesc(Long milestoneId);

    boolean existsByMilestoneIdAndType(Long milestoneId, Transaction.TransactionType type);

    boolean existsByMilestoneIdAndTypeAndStatusIn(
            Long milestoneId,
            Transaction.TransactionType type,
            Collection<Transaction.TransactionStatus> statuses);

    boolean existsByMilestoneIdAndTypeAndStatusAndProofKeyIsNotNull(
            Long milestoneId,
            Transaction.TransactionType type,
            Transaction.TransactionStatus status);

    boolean existsByJobIdAndMilestoneIdIsNullAndType(Long jobId, Transaction.TransactionType type);

    boolean existsByJobIdAndMilestoneIdIsNullAndTypeAndStatusIn(
            Long jobId,
            Transaction.TransactionType type,
            Collection<Transaction.TransactionStatus> statuses);

    Optional<Transaction> findFirstByJobIdAndMilestoneIdIsNullAndTypeAndStatusOrderByDateDesc(
            Long jobId,
            Transaction.TransactionType type,
            Transaction.TransactionStatus status);

    /** All confirmed money received from clients via bank transfer */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'INBOUND_BANK_TRANSFER' AND t.status = 'RECEIVED'")
    Double calculateTotalRevenue();

    /** Subcontractor payouts awaiting manual bank transfer (PENDING or PROCESSING) */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'OUTBOUND_MANUAL' AND t.status IN ('PENDING', 'PROCESSING')")
    Double calculatePendingPayouts();

    /** All outbound amounts to subcontractors */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'OUTBOUND_MANUAL'")
    Double calculateTotalDebits();

    /** Total confirmed inbound bank transfer payments made by a specific client */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'INBOUND_BANK_TRANSFER' AND t.status = 'RECEIVED' AND t.relatedUser.email = :email")
    Double calculateTotalSpentByUser(@Param("email") String email);

    /** Total settled payouts earned by a specific freelancer */
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.type = 'OUTBOUND_MANUAL' AND t.status = 'SETTLED' AND t.relatedUser.email = :email")
    Double calculateSettledEarningsByUser(@Param("email") String email);

    /** Fetch all transactions of a given type and status ordered oldest first */
    List<Transaction> findByTypeAndStatusOrderByDateAsc(Transaction.TransactionType type, Transaction.TransactionStatus status);

    /** Fetch all payouts (any status) for a specific freelancer */
    List<Transaction> findByFreelancerIdAndType(Long freelancerId, Transaction.TransactionType type);
}
