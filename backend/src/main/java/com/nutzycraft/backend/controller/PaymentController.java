package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.PaymentDTOs.JobPaymentSummaryDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.PlatformBankDetailsDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO;
import com.nutzycraft.backend.security.CurrentUser;
import com.nutzycraft.backend.service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * PaymentController — Manual Bank Transfer Workflow (Agency Model).
 *
 * Clients transfer funds directly to NutzyCraft's bank account and upload proof slips.
 * Admins review and approve/reject inbound transfers, and later settle subcontractor payouts
 * with mandatory transfer slip proof.
 */
@RestController
@RequestMapping("/api/payment")
public class PaymentController {

    @Autowired
    private PaymentService paymentService;

    /**
     * Returns NutzyCraft's receiving bank account details for manual client transfers.
     */
    @GetMapping("/bank-details")
    public ResponseEntity<PlatformBankDetailsDTO> getPlatformBankDetails() {
        return ResponseEntity.ok(paymentService.getPlatformBankDetails());
    }

    /**
     * Returns the current platform commission fee percentage deducted from freelancer payouts.
     */
    @GetMapping("/platform-fee")
    public ResponseEntity<Map<String, Double>> getPlatformFee() {
        return ResponseEntity.ok(Map.of("platformFeePercent", paymentService.getPlatformFeePercent()));
    }

    /**
     * Client submits proof of a manual bank transfer for a milestone or whole job.
     * The chargeable amount is always derived server-side from the milestone/job record.
     */
    @PostMapping(value = "/bank-transfer/submit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<TransactionDTO> submitBankTransfer(
            @RequestParam("proof") MultipartFile proof,
            @RequestParam(value = "milestoneId", required = false) Long milestoneId,
            @RequestParam(value = "jobId", required = false) Long jobId,
            @RequestParam(value = "transactionId", required = false) Long transactionId,
            @RequestParam(value = "referenceNumber", required = false) String referenceNumber) {
        TransactionDTO dto = paymentService.submitInboundBankTransfer(
                proof,
                milestoneId,
                jobId,
                transactionId,
                referenceNumber,
                CurrentUser.email(),
                CurrentUser.isAdmin()
        );
        return ResponseEntity.ok(dto);
    }

    /**
     * Returns role-scoped payment & payout status for a job and its milestones.
     */
    @GetMapping("/job/{jobId}")
    public ResponseEntity<JobPaymentSummaryDTO> getJobPaymentSummary(@PathVariable @NonNull Long jobId) {
        return ResponseEntity.ok(paymentService.getJobPaymentSummary(
                jobId, CurrentUser.email(), CurrentUser.isAdmin()));
    }
}
