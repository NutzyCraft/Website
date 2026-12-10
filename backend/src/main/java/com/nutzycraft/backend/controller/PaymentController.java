package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.config.CorsConfig;
import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Milestone;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.MilestoneRepository;
import com.nutzycraft.backend.repository.UserRepository;
import com.nutzycraft.backend.security.CurrentUser;
import com.nutzycraft.backend.service.PayHereService;
import com.nutzycraft.backend.service.PaymentService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * PaymentController — Agency Model
 *
 * All payments route exclusively to the primary Nutzycraft Pvt Ltd merchant account.
 */
@RestController
@RequestMapping("/api/payment")
@Slf4j
public class PaymentController {

    private static final Pattern ORDER_MILESTONE_PATTERN = Pattern.compile("^NC-M(\\d+)-.*");

    @Autowired
    private PayHereService payHereService;

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private MilestoneRepository milestoneRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Generates signed PayHere checkout parameters for an authenticated client's milestone.
     * The chargeable amount is always derived server-side from the milestone record.
     */
    @PostMapping("/payhere/initiate")
    public ResponseEntity<Map<String, Object>> initiatePayment(
            @RequestBody Map<String, Object> request,
            @RequestHeader(value = "Origin", required = false) String origin) {
        if (request == null || request.get("milestoneId") == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "milestoneId is required");
        }

        Long milestoneId;
        try {
            milestoneId = Long.parseLong(String.valueOf(request.get("milestoneId")));
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid milestoneId");
        }

        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Milestone not found"));

        Job job = milestone.getJob();
        String callerEmail = CurrentUser.email();
        boolean isClient = job != null && job.getClient() != null
                && job.getClient().getEmail().equalsIgnoreCase(callerEmail);
        if (!isClient && !CurrentUser.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the job client can fund this milestone");
        }
        if ("PAID".equalsIgnoreCase(milestone.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Milestone has already been paid");
        }
        if (milestone.getAmount() == null || milestone.getAmount() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Milestone amount must be greater than zero");
        }

        BigDecimal serverAmount = BigDecimal.valueOf(milestone.getAmount()).setScale(2, RoundingMode.HALF_UP);
        String itemDescription = milestone.getTitle() != null && !milestone.getTitle().isBlank()
                ? milestone.getTitle()
                : "NutzyCraft Project Milestone";
        String validatedOrigin = (origin != null && CorsConfig.ALLOWED_ORIGINS.contains(origin)) ? origin : null;
        Long jobId = job != null ? job.getId() : null;

        Map<String, Object> params = payHereService.generateCheckoutParams(
                serverAmount, itemDescription, milestoneId, jobId, callerEmail, validatedOrigin);
        return ResponseEntity.ok(params);
    }

    /**
     * PayHere server-to-server notification endpoint.
     * Permitted in SecurityConfig; authenticated strictly via PayHere's MD5 signature,
     * merchant ID check, currency check, and server-side milestone amount match.
     */
    @PostMapping("/payhere/notify")
    public ResponseEntity<Void> payHereNotify(
            @RequestParam String merchant_id,
            @RequestParam String order_id,
            @RequestParam String payment_id,
            @RequestParam String payhere_amount,
            @RequestParam String payhere_currency,
            @RequestParam String status_code,
            @RequestParam String md5sig,
            @RequestParam(required = false) String custom_1,
            @RequestParam(required = false) String custom_2) {

        boolean valid = payHereService.verifyNotification(
                merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig);
        if (!valid) {
            log.warn("Rejected PayHere notify for order {}: invalid signature or merchant_id", order_id);
            return ResponseEntity.ok().build();
        }

        if (!"2".equals(status_code)) {
            return ResponseEntity.ok().build();
        }

        try {
            Long milestoneId = extractMilestoneId(custom_1, order_id);
            if (milestoneId == null) {
                log.warn("PayHere notify missing milestoneId for order {}", order_id);
                return ResponseEntity.ok().build();
            }

            Milestone milestone = milestoneRepository.findById(milestoneId).orElse(null);
            if (milestone == null) {
                log.warn("PayHere notify referenced unknown milestone {}", milestoneId);
                return ResponseEntity.ok().build();
            }

            if (!"LKR".equalsIgnoreCase(payhere_currency)) {
                log.warn("PayHere notify currency mismatch for milestone {}: {}", milestoneId, payhere_currency);
                return ResponseEntity.ok().build();
            }

            BigDecimal paidAmount = new BigDecimal(payhere_amount).setScale(2, RoundingMode.HALF_UP);
            BigDecimal expectedAmount = BigDecimal.valueOf(milestone.getAmount() != null ? milestone.getAmount() : 0.0)
                    .setScale(2, RoundingMode.HALF_UP);
            if (paidAmount.subtract(expectedAmount).abs().compareTo(new BigDecimal("0.01")) > 0) {
                log.warn("PayHere notify amount mismatch for milestone {}: expected {}, got {}",
                        milestoneId, expectedAmount, paidAmount);
                return ResponseEntity.ok().build();
            }

            User client = null;
            if (custom_2 != null && !custom_2.isBlank()) {
                client = userRepository.findByEmail(custom_2).orElse(null);
            }

            String description = "PayHere Payment: " + order_id + " (Ref: " + payment_id + ")";
            paymentService.recordInboundPayment(description, client, paidAmount.doubleValue(), milestoneId);
        } catch (Exception e) {
            log.error("Error processing PayHere notification for order {}: {}", order_id, e.getMessage(), e);
        }

        return ResponseEntity.ok().build();
    }

    private Long extractMilestoneId(String custom1, String orderId) {
        if (custom1 != null && !custom1.isBlank()) {
            try {
                return Long.parseLong(custom1.trim());
            } catch (NumberFormatException ignored) {
            }
        }
        if (orderId != null) {
            Matcher matcher = ORDER_MILESTONE_PATTERN.matcher(orderId);
            if (matcher.matches()) {
                try {
                    return Long.parseLong(matcher.group(1));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return null;
    }
}
