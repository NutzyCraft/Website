package com.nutzycraft.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PayHereServiceTest {

    private PayHereService createService(boolean live) {
        PayHereService service = new PayHereService();
        ReflectionTestUtils.setField(service, "merchantId", "1211149");
        ReflectionTestUtils.setField(service, "merchantSecret", "secret123");
        ReflectionTestUtils.setField(service, "live", live);
        ReflectionTestUtils.setField(service, "appUrl", "http://localhost:8081");
        ReflectionTestUtils.setField(service, "defaultFrontendUrl", "https://nutzycraft.com");
        return service;
    }

    @Test
    void generateCheckoutParams_usesBooleanLiveAndFrontendReturnUrl() {
        PayHereService service = createService(false);
        Map<String, Object> params = service.generateCheckoutParams(
                new BigDecimal("1500.5"),
                "Milestone 1",
                42L,
                7L,
                "client@example.com",
                "http://localhost:5500");

        assertEquals(Boolean.FALSE, params.get("live"));
        assertEquals("1500.50", params.get("amount"));
        assertEquals("LKR", params.get("currency"));
        assertEquals("42", params.get("custom1"));
        assertEquals("client@example.com", params.get("custom2"));
        assertTrue(((String) params.get("orderId")).startsWith("NC-M42-"));
        assertEquals("http://localhost:5500/client-track-job.html?jobId=7&payment=success", params.get("returnUrl"));
        assertEquals("http://localhost:8081/api/payment/payhere/notify", params.get("notifyUrl"));
    }

    @Test
    void verifyNotification_validatesMerchantIdAndSignature() {
        PayHereService service = createService(false);
        Map<String, Object> checkout = service.generateCheckoutParams(
                new BigDecimal("2500.00"),
                "Design",
                10L,
                1L,
                "c@example.com",
                null);
        String orderId = (String) checkout.get("orderId");

        // Recompute expected PayHere notify md5sig for status_code = 2
        String secretMd5 = md5("secret123").toUpperCase();
        String sig = md5("1211149" + orderId + "2500.00" + "LKR" + "2" + secretMd5).toUpperCase();

        assertTrue(service.verifyNotification("1211149", orderId, "2500.00", "LKR", "2", sig));
        assertFalse(service.verifyNotification("9999999", orderId, "2500.00", "LKR", "2", sig));
        assertFalse(service.verifyNotification("1211149", orderId, "1.00", "LKR", "2", sig));
    }

    @Test
    void generateCheckoutParams_rejectsTestSecretsInLiveMode() {
        PayHereService service = new PayHereService();
        ReflectionTestUtils.setField(service, "merchantId", "TEST_MERCHANT_ID");
        ReflectionTestUtils.setField(service, "merchantSecret", "TEST_MERCHANT_SECRET");
        ReflectionTestUtils.setField(service, "live", true);

        assertThrows(IllegalStateException.class, () ->
                service.generateCheckoutParams(new BigDecimal("100.00"), "Test", 1L, 1L, "a@b.com", null));
    }

    private String md5(String input) {
        try {
            var md = java.security.MessageDigest.getInstance("MD5");
            byte[] bytes = md.digest(input.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : bytes) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
