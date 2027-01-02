package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.PaymentDTOs.ProofUrlDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO;
import com.nutzycraft.backend.security.CurrentUser;
import com.nutzycraft.backend.service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    @Autowired
    private PaymentService paymentService;

    /**
     * Returns the logged-in user's transaction history as safe DTOs
     * (INBOUND_BANK_TRANSFER for clients, OUTBOUND_MANUAL payouts for freelancers).
     */
    @GetMapping
    public List<TransactionDTO> getMyTransactions() {
        return paymentService.getMyTransactions(CurrentUser.email());
    }

    /**
     * Returns a fresh 15-minute presigned download URL for a transaction's uploaded bank transfer slip.
     * Restricted strictly to the transaction owner or ADMIN.
     */
    @GetMapping("/{id}/proof")
    public ResponseEntity<ProofUrlDTO> getTransactionProof(@PathVariable @NonNull Long id) {
        return ResponseEntity.ok(paymentService.getTransactionProofUrl(
                id, CurrentUser.email(), CurrentUser.isAdmin()));
    }

    /**
     * Freelancer requests a manual bank transfer for an approved (PENDING) milestone/job payout.
     * Transitions status: PENDING → PROCESSING and notifies admin.
     */
    @PostMapping("/{id}/request-payout")
    public ResponseEntity<Map<String, Object>> requestPayout(@PathVariable @NonNull Long id) {
        TransactionDTO updated = paymentService.requestPayout(id, CurrentUser.email());
        return ResponseEntity.ok(Map.of(
                "message", "Payout requested successfully. Admin will process your bank transfer shortly.",
                "transaction", updated
        ));
    }
}
