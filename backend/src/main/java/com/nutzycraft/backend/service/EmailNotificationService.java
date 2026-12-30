package com.nutzycraft.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);
    private static final String FROM_ADDRESS = "NutzyCraft <info@nutzycraft.com>";
    private static final String RESEND_API_BASE_URL = "https://api.resend.com";

    private final String resendApiKey;
    private final RestClient restClient;

    @Autowired
    public EmailNotificationService(@Value("${resend.api-key:}") String resendApiKey) {
        this(resendApiKey, RestClient.builder().baseUrl(RESEND_API_BASE_URL).build());
    }

    EmailNotificationService(String resendApiKey, RestClient restClient) {
        this.resendApiKey = resendApiKey != null ? resendApiKey : "";
        this.restClient = restClient;
    }

    public void sendTemplateEmail(String recipientEmail, String templateName, Map<String, Object> variables) {
        try {
            Map<String, Object> cleanVariables = new LinkedHashMap<>();
            if (variables != null) {
                variables.forEach((key, value) -> {
                    if (key != null && value != null) {
                        cleanVariables.put(key, value instanceof Number ? value : String.valueOf(value));
                    }
                });
            }

            Map<String, Object> templatePayload = new LinkedHashMap<>();
            templatePayload.put("id", templateName);
            if (!cleanVariables.isEmpty()) {
                templatePayload.put("variables", cleanVariables);
            }

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("from", FROM_ADDRESS);
            body.put("to", List.of(recipientEmail));
            body.put("subject", generateSubjectForTemplate(templateName));
            body.put("template", templatePayload);

            Map<String, Object> response = restClient.post()
                    .uri("/emails")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + resendApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            Object resendId = response != null ? response.get("id") : null;
            log.info("Email sent successfully to {} using Resend template '{}'. Resend ID: {}",
                    recipientEmail, templateName, resendId);

        } catch (Exception e) {
            log.error("Failed to send email to {} using Resend template '{}': {}",
                    recipientEmail, templateName, e.getMessage(), e);
        }
    }

    private String generateSubjectForTemplate(String templateName) {
        return switch (templateName) {
            case "account-creation-freelancer", "account-creation-clients" -> "Welcome to NutzyCraft!";
            case "freelancer-give-proposal" -> "New Proposal for Your Project";
            case "client-accept-proposal" -> "Your Proposal Was Accepted!";
            case "msg-from-freelancer-to-client", "msg-from-client-to-freelancer" -> "New Message on NutzyCraft";
            case "bank-transfer-submitted-admin" -> "New Bank Transfer Proof Submitted";
            case "bank-transfer-approved-client" -> "Your Payment Has Been Approved";
            case "bank-transfer-approved-freelancer" -> "Client Payment Received — Payout Ready";
            case "bank-transfer-rejected-client" -> "Bank Transfer Proof Rejected — Action Required";
            case "payout-requested-admin" -> "Freelancer Payout Request Pending";
            case "payout-settled-freelancer" -> "Your Payout Has Been Transferred";
            case "kyc-submitted-admin" -> "New KYC Verification Submitted";
            case "kyc-approved-freelancer" -> "Your Identity Has Been Verified!";
            case "kyc-rejected-freelancer" -> "Identity Verification Needs Attention";
            case "dispute-filed-admin" -> "New Dispute Filed — Review Required";
            case "dispute-filed-freelancer" -> "A Dispute Was Opened on Your Project";
            case "dispute-resolved" -> "Your NutzyCraft Dispute Has Been Resolved";
            case "contact-form-submitted-admin" -> "New Contact Form Inquiry";
            case "support-ticket-submitted-admin" -> "New Support Ticket Received";
            case "support-ticket-resolved" -> "Your Support Ticket Has Been Resolved";
            case "job-completed-freelancer" -> "Project Marked Complete!";
            case "review-received" -> "You Received a New Review on NutzyCraft!";
            case "milestone-completed" -> "Milestone Marked Complete!";
            case "account-status-changed" -> "Update to Your NutzyCraft Account Status";
            default -> "NutzyCraft Notification";
        };
    }
}
