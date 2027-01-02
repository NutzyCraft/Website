package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.AdminJobDTO;
import com.nutzycraft.backend.dto.AdminUserDTO;
import com.nutzycraft.backend.dto.DashboardStatsDTO;
import com.nutzycraft.backend.service.AdminService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @GetMapping("/dashboard/stats")
    public ResponseEntity<DashboardStatsDTO> getDashboardStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserDTO>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ResponseEntity.ok(adminService.getAllUsers(page, size));
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<Void> updateUserStatus(@PathVariable Long id, @RequestParam boolean active) {
        adminService.updateUserStatus(id, active);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/kyc")
    public ResponseEntity<List<com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO>> getKycSubmissions(
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(adminService.getKycSubmissions(status));
    }

    @PutMapping("/kyc/{freelancerId}/approve")
    public ResponseEntity<com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO> approveKyc(
            @PathVariable @NonNull Long freelancerId) {
        return ResponseEntity.ok(adminService.approveKyc(freelancerId));
    }

    @PutMapping("/kyc/{freelancerId}/reject")
    public ResponseEntity<com.nutzycraft.backend.dto.AdminDTOs.AdminKycDTO> rejectKyc(
            @PathVariable @NonNull Long freelancerId,
            @RequestBody(required = false) com.nutzycraft.backend.dto.AdminDTOs.RejectKycRequest request) {
        String reason = request != null ? request.getReason() : null;
        return ResponseEntity.ok(adminService.rejectKyc(freelancerId, reason));
    }

    @GetMapping("/jobs")
    public ResponseEntity<List<AdminJobDTO>> getAllJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ResponseEntity.ok(adminService.getAllJobs(page, size));
    }

    @GetMapping("/finance")
    public ResponseEntity<com.nutzycraft.backend.dto.AdminDTOs.AdminFinanceDTO> getFinanceStats() {
        return ResponseEntity.ok(adminService.getFinanceStats());
    }

    @GetMapping("/disputes")
    public ResponseEntity<List<com.nutzycraft.backend.dto.AdminDTOs.AdminDisputeDTO>> getAllDisputes(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ResponseEntity.ok(adminService.getAllDisputes(page, size));
    }

    @GetMapping("/support")
    public ResponseEntity<List<com.nutzycraft.backend.dto.AdminDTOs.AdminSupportDTO>> getAllSupportMessages(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ResponseEntity.ok(adminService.getAllSupportMessages(page, size));
    }

    @GetMapping("/settings")
    public ResponseEntity<com.nutzycraft.backend.dto.AdminDTOs.SystemSettingsDTO> getSettings() {
        return ResponseEntity.ok(adminService.getSystemSettings());
    }

    @PostMapping("/settings")
    public ResponseEntity<Void> updateSettings(
            @RequestBody com.nutzycraft.backend.dto.AdminDTOs.SystemSettingsDTO settings) {
        adminService.updateSystemSettings(settings);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<com.nutzycraft.backend.dto.AdminDTOs.NotificationDTO>> getNotifications() {
        return ResponseEntity.ok(adminService.getNotifications());
    }

    @PutMapping("/disputes/{id}/resolve")
    public ResponseEntity<Void> resolveDispute(@PathVariable Long id) {
        adminService.resolveDispute(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/support/{id}/resolve")
    public ResponseEntity<Void> resolveSupport(@PathVariable Long id) {
        adminService.resolveSupportMessage(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/finance/export")
    public void exportFinanceReport(jakarta.servlet.http.HttpServletResponse response) throws java.io.IOException {
        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=finance_report.csv");

        com.nutzycraft.backend.dto.AdminDTOs.AdminFinanceDTO stats = adminService.getFinanceStats();
        java.io.PrintWriter writer = response.getWriter();

        // Write CSV Header
        writer.println("Transaction ID,Description,User,Type,Amount,Status,Date");

        // Write Data
        List<com.nutzycraft.backend.dto.AdminDTOs.AdminTransactionItemDTO> transactions =
                (stats != null && stats.getRecentTransactions() != null)
                        ? stats.getRecentTransactions()
                        : java.util.Collections.emptyList();
        for (com.nutzycraft.backend.dto.AdminDTOs.AdminTransactionItemDTO trx : transactions) {
            double amount = trx.getAmount() != null ? trx.getAmount() : 0.0;
            writer.printf("%d,\"%s\",\"%s\",%s,%.2f,%s,%s%n",
                    trx.getId(),
                    escapeCsv(trx.getDescription()),
                    escapeCsv(trx.getUserName()),
                    trx.getType(),
                    amount,
                    trx.getStatus(),
                    trx.getDate());
        }
    }

    /**
     * Returns all pending subcontractor payouts with bank details for admin processing.
     * Includes both PENDING (queued automatically) and PROCESSING (freelancer requested) entries.
     */
    @GetMapping("/finance/payouts")
    public ResponseEntity<java.util.List<com.nutzycraft.backend.dto.AdminDTOs.PendingPayoutDTO>> getPendingPayouts() {
        return ResponseEntity.ok(adminService.getPendingPayouts());
    }

    /**
     * Admin marks a manual bank transfer payout as complete (SETTLED) with a required transfer slip proof.
     */
    @PutMapping(value = "/finance/payouts/{id}/settle", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> settlePayoutTransaction(
            @PathVariable @NonNull Long id,
            @RequestParam("proof") org.springframework.web.multipart.MultipartFile proof,
            @RequestParam(value = "referenceNumber", required = false) String referenceNumber) {
        com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO updated = adminService.markPayoutSettled(
                id, proof, referenceNumber, com.nutzycraft.backend.security.CurrentUser.email());
        return ResponseEntity.ok(Map.of(
                "message", "Payout marked as settled",
                "transaction", updated
        ));
    }

    /**
     * Admin uploads or replaces the transfer slip proof on an outbound payout.
     */
    @PostMapping(value = "/finance/payouts/{id}/proof", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadPayoutProof(
            @PathVariable @NonNull Long id,
            @RequestParam("proof") org.springframework.web.multipart.MultipartFile proof,
            @RequestParam(value = "referenceNumber", required = false) String referenceNumber) {
        com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO updated =
                adminService.uploadPayoutProof(id, proof, referenceNumber);
        return ResponseEntity.ok(Map.of(
                "message", "Payout proof updated",
                "transaction", updated
        ));
    }

    /**
     * Admin confirms that a client's inbound bank transfer was received (PENDING → RECEIVED).
     * Requires uploaded proof slip; marks milestone PAID and queues subcontractor payout.
     */
    @PutMapping("/finance/inbound/{id}/confirm")
    public ResponseEntity<?> confirmInboundBankTransfer(@PathVariable @NonNull Long id) {
        adminService.confirmInboundPayment(id, com.nutzycraft.backend.security.CurrentUser.email());
        return ResponseEntity.ok(Map.of("message", "Inbound bank transfer confirmed and payout queued"));
    }

    /**
     * Admin rejects a client's inbound bank transfer proof (PENDING → REJECTED) with a reason.
     */
    @PutMapping("/finance/inbound/{id}/reject")
    public ResponseEntity<?> rejectInboundBankTransfer(
            @PathVariable @NonNull Long id,
            @RequestBody(required = false) com.nutzycraft.backend.dto.PaymentDTOs.RejectInboundRequest request) {
        String reason = request != null ? request.getReason() : null;
        adminService.rejectInboundPayment(id, reason, com.nutzycraft.backend.security.CurrentUser.email());
        return ResponseEntity.ok(Map.of("message", "Inbound bank transfer rejected"));
    }

    /**
     * Get all soft-deleted users
     */
    @GetMapping("/users/deleted")
    public ResponseEntity<List<Map<String, Object>>> getDeletedUsers() {
        return ResponseEntity.ok(adminService.getDeletedUsers());
    }

    /**
     * Restore a soft-deleted user account
     */
    @PutMapping("/users/{id}/restore")
    public ResponseEntity<?> restoreUser(@PathVariable @NonNull Long id) {
        try {
            adminService.restoreUser(id);
            return ResponseEntity.ok(Map.of("message", "User restored successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", safeErrorMessage(e)));
        }
    }

    /**
     * Permanently delete a soft-deleted user account
     * Admin can delete at their discretion (no 30-day enforcement)
     */
    @DeleteMapping("/users/{id}/permanent")
    public ResponseEntity<?> permanentlyDeleteUser(@PathVariable @NonNull Long id) {
        try {
            adminService.permanentlyDeleteUser(id);
            return ResponseEntity.ok(Map.of("message", "User permanently deleted"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", safeErrorMessage(e)));
        }
    }

    private String escapeCsv(String value) {
        return value == null ? "" : value.replace("\"", "\"\"");
    }

    private String safeErrorMessage(Exception e) {
        return (e.getMessage() != null && !e.getMessage().isBlank()) ? e.getMessage() : "Request failed";
    }
}
