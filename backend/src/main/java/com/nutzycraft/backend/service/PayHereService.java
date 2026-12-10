package com.nutzycraft.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * PayHere Integration Service (Agency Model).
 *
 * All payments route 100% to the primary Nutzycraft merchant account.
 * There are NO sub-merchant, split-payment, or transfer_data parameters.
 */
@Service
public class PayHereService {

    @Value("${payhere.merchant.id:TEST_MERCHANT_ID}")
    private String merchantId;

    @Value("${payhere.merchant.secret:TEST_MERCHANT_SECRET}")
    private String merchantSecret;

    @Value("${payhere.live:false}")
    private boolean live;

    @Value("${app.url:http://localhost:8080}")
    private String appUrl;

    @Value("${app.frontend-url:https://nutzycraft.com}")
    private String defaultFrontendUrl;

    /**
     * Generates all parameters needed for the PayHere checkout form.
     */
    public Map<String, Object> generateCheckoutParams(
            BigDecimal amountLkr,
            String itemDescription,
            Long milestoneId,
            Long jobId,
            String clientEmail,
            String frontendOrigin) {
        if (live && ("TEST_MERCHANT_ID".equals(merchantId) || "TEST_MERCHANT_SECRET".equals(merchantSecret))) {
            throw new IllegalStateException("Live PayHere credentials are not configured");
        }
        if (amountLkr == null || amountLkr.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }

        String shortNonce = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String orderId = "NC-" + (milestoneId != null ? "M" + milestoneId + "-" + shortNonce : shortNonce);
        String formattedAmount = amountLkr.setScale(2, RoundingMode.HALF_UP).toPlainString();
        String currency = "LKR";
        String hash = generateHash(orderId, formattedAmount, currency);

        String returnBase = (frontendOrigin != null && !frontendOrigin.isBlank()) ? frontendOrigin : defaultFrontendUrl;
        String jobQuery = jobId != null ? "jobId=" + jobId + "&" : "";

        Map<String, Object> params = new HashMap<>();
        params.put("merchantId", merchantId);
        params.put("orderId", orderId);
        params.put("items", itemDescription);
        params.put("amount", formattedAmount);
        params.put("currency", currency);
        params.put("hash", hash);
        params.put("custom1", milestoneId != null ? String.valueOf(milestoneId) : "");
        params.put("custom2", clientEmail != null ? clientEmail : "");
        params.put("returnUrl", returnBase + "/client-track-job.html?" + jobQuery + "payment=success");
        params.put("cancelUrl", returnBase + "/client-track-job.html?" + jobQuery + "payment=cancelled");
        params.put("notifyUrl", appUrl + "/api/payment/payhere/notify");
        params.put("live", live);

        return params;
    }

    /**
     * Verifies the PayHere notify (webhook) call to confirm a payment is genuine.
     */
    public boolean verifyNotification(String merchantIdReceived, String orderId, String amount,
            String currency, String statusCode, String receivedMd5Sig) {
        if (merchantIdReceived == null || !merchantIdReceived.equals(merchantId) || receivedMd5Sig == null) {
            return false;
        }
        if (live && "TEST_MERCHANT_SECRET".equals(merchantSecret)) {
            return false;
        }
        try {
            String secretHash = md5(merchantSecret).toUpperCase();
            String localSig = md5(merchantId + orderId + amount + currency + statusCode + secretHash).toUpperCase();
            return MessageDigest.isEqual(
                    localSig.getBytes(StandardCharsets.UTF_8),
                    receivedMd5Sig.trim().toUpperCase().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }

    private String generateHash(String orderId, String amount, String currency) {
        try {
            String secretHash = md5(merchantSecret).toUpperCase();
            return md5(merchantId + orderId + amount + currency + secretHash).toUpperCase();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PayHere hash", e);
        }
    }

    private String md5(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("MD5");
        byte[] bytes = md.digest(input.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    public boolean isLive() {
        return live;
    }
}
