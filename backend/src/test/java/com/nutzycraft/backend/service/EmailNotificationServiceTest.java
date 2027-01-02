package com.nutzycraft.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class EmailNotificationServiceTest {

    private MockRestServiceServer mockServer;
    private EmailNotificationService service;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.resend.com");
        mockServer = MockRestServiceServer.bindTo(builder).build();
        service = new EmailNotificationService("re_test_key", builder.build());
    }

    @Test
    void sendsResendHostedTemplatePayloadWithoutInlineHtml() {
        mockServer.expect(requestTo("https://api.resend.com/emails"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer re_test_key"))
                .andExpect(jsonPath("$.from").value("NutzyCraft <info@nutzycraft.com>"))
                .andExpect(jsonPath("$.to[0]").value("admin@nutzycraft.com"))
                .andExpect(jsonPath("$.subject").value("Freelancer Payout Request Pending"))
                .andExpect(jsonPath("$.template.id").value("payout-requested-admin"))
                .andExpect(jsonPath("$.template.variables.freelancer_name").value("Alice"))
                .andExpect(jsonPath("$.template.variables.description").value("Website Milestone 1"))
                .andExpect(jsonPath("$.template.variables.amount").value("25,000.00"))
                .andExpect(jsonPath("$.template.variables.bank_name").value("Commercial Bank"))
                .andExpect(jsonPath("$.html").doesNotExist())
                .andRespond(withSuccess("{\"id\":\"email_123\"}", MediaType.APPLICATION_JSON));

        service.sendTemplateEmail(
                "admin@nutzycraft.com",
                "payout-requested-admin",
                Map.of(
                        "freelancer_name", "Alice",
                        "description", "Website Milestone 1",
                        "amount", "25,000.00",
                        "bank_name", "Commercial Bank"
                )
        );

        mockServer.verify();
    }

    @Test
    void allTwentyFiveTemplatesRouteToResendTemplateEndpoint() {
        Map<String, Map<String, Object>> cases = new LinkedHashMap<>();
        cases.put("account-creation-freelancer", Map.of("name", "Alice"));
        cases.put("account-creation-clients", Map.of("name", "Bob"));
        cases.put("freelancer-give-proposal", Map.of("client_name", "Bob", "freelancer_name", "Alice", "job_title", "Web App"));
        cases.put("client-accept-proposal", Map.of("freelancer_name", "Alice", "client_name", "Bob", "job_title", "Web App"));
        cases.put("msg-from-freelancer-to-client", Map.of("client_name", "Bob", "freelancer_name", "Alice", "message_preview", "Hi!"));
        cases.put("msg-from-client-to-freelancer", Map.of("freelancer_name", "Alice", "client_name", "Bob", "message_preview", "Hello!"));
        cases.put("bank-transfer-submitted-admin", Map.of("client_name", "Bob", "description", "Logo Design", "amount", "15,000.00"));
        cases.put("bank-transfer-approved-client", Map.of("client_name", "Bob", "description", "Logo Design", "amount", "15,000.00"));
        cases.put("bank-transfer-approved-freelancer", Map.of("freelancer_name", "Alice", "description", "Logo Design", "amount", "13,500.00"));
        cases.put("bank-transfer-rejected-client", Map.of("client_name", "Bob", "description", "Logo Design", "reason", "Slip image is blurry"));
        cases.put("payout-requested-admin", Map.of("freelancer_name", "Alice", "description", "Logo Design", "amount", "13,500.00", "bank_name", "Sampath Bank"));
        cases.put("payout-settled-freelancer", Map.of("freelancer_name", "Alice", "description", "Logo Design", "amount", "13,500.00"));
        cases.put("kyc-submitted-admin", Map.of("freelancer_name", "Alice", "document_type", "NIC"));
        cases.put("kyc-approved-freelancer", Map.of("freelancer_name", "Alice"));
        cases.put("kyc-rejected-freelancer", Map.of("freelancer_name", "Alice", "reason", "Blurry photo"));
        cases.put("dispute-filed-admin", Map.of("client_name", "Bob", "freelancer_name", "Alice", "issue", "Late delivery"));
        cases.put("dispute-filed-freelancer", Map.of("freelancer_name", "Alice", "client_name", "Bob", "issue", "Late delivery"));
        cases.put("dispute-resolved", Map.of("recipient_name", "Bob", "issue", "Late delivery"));
        cases.put("contact-form-submitted-admin", Map.of("sender_name", "Visitor", "sender_email", "v@example.com", "sender_role", "Client", "category", "Billing", "message", "Hello"));
        cases.put("support-ticket-submitted-admin", Map.of("sender_name", "Alice", "sender_role", "FREELANCER", "subject", "Help", "message", "Need assistance"));
        cases.put("support-ticket-resolved", Map.of("recipient_name", "Alice", "subject", "Help"));
        cases.put("job-completed-freelancer", Map.of("freelancer_name", "Alice", "client_name", "Bob", "job_title", "Web App"));
        cases.put("review-received", Map.of("recipient_name", "Alice", "reviewer_name", "Bob", "job_title", "Web App", "rating", "5", "review_text", "Great work!"));
        cases.put("milestone-completed", Map.of("freelancer_name", "Alice", "client_name", "Bob", "job_title", "Web App", "milestone_title", "Design Phase"));
        cases.put("account-status-changed", Map.of("recipient_name", "Alice", "status_label", "Reactivated", "status_message", "Account active again."));

        for (var entry : cases.entrySet()) {
            mockServer.reset();
            mockServer.expect(requestTo("https://api.resend.com/emails"))
                    .andExpect(method(HttpMethod.POST))
                    .andExpect(jsonPath("$.template.id").value(entry.getKey()))
                    .andExpect(jsonPath("$.html").doesNotExist())
                    .andRespond(withSuccess("{\"id\":\"email_ok\"}", MediaType.APPLICATION_JSON));

            service.sendTemplateEmail("user@example.com", entry.getKey(), entry.getValue());
            mockServer.verify();
        }
    }
}
