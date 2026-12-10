package com.nutzycraft.backend.service;

import com.resend.Resend;
import com.resend.services.emails.model.CreateEmailOptions;
import com.resend.services.emails.model.CreateEmailResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.util.Map;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);
    private static final String FROM_ADDRESS = "NutzyCraft <info@nutzycraft.com>";

    private final Resend resend;

    public EmailNotificationService(Resend resend) {
        this.resend = resend;
    }

    public void sendTemplateEmail(String recipientEmail, String templateName, Map<String, Object> variables) {
        try {
            String htmlContent = generateHtmlForTemplate(templateName, variables);
            String subject = generateSubjectForTemplate(templateName, variables);

            CreateEmailOptions params = CreateEmailOptions.builder()
                    .from(FROM_ADDRESS)
                    .to(recipientEmail)
                    .subject(subject)
                    .html(htmlContent)
                    .build();

            CreateEmailResponse response = resend.emails().send(params);
            log.info("Email sent successfully to {} using template {}. Resend ID: {}",
                    recipientEmail, templateName, response.getId());

        } catch (Exception e) {
            log.error("Failed to send email to {} using template {}: {}",
                    recipientEmail, templateName, e.getMessage(), e);
        }
    }

    private String esc(Map<String, Object> variables, String key, String fallback) {
        if (variables == null || !variables.containsKey(key) || variables.get(key) == null) {
            return HtmlUtils.htmlEscape(fallback);
        }
        return HtmlUtils.htmlEscape(String.valueOf(variables.get(key)));
    }

    private String generateHtmlForTemplate(String templateName, Map<String, Object> variables) {
        return switch (templateName) {
            case "account-creation-freelancer" ->
                    "<h1>Welcome to NutzyCraft, " + esc(variables, "name", "Creator") + "!</h1>"
                            + "<p>We are excited to have you as a freelancer on our platform.</p>";
            case "account-creation-clients" ->
                    "<h1>Welcome to NutzyCraft, " + esc(variables, "name", "Client") + "!</h1>"
                            + "<p>We are excited to help you find the best freelancers.</p>";
            case "freelancer-give-proposal" ->
                    "<h2>New Proposal Received</h2>"
                            + "<p>Hello " + esc(variables, "client_name", "there") + ",</p>"
                            + "<p><strong>" + esc(variables, "freelancer_name", "A freelancer")
                            + "</strong> submitted a proposal for <strong>" + esc(variables, "job_title", "your project") + "</strong>.</p>";
            case "client-accept-proposal" ->
                    "<h2>Proposal Accepted!</h2>"
                            + "<p>Hello " + esc(variables, "freelancer_name", "there") + ",</p>"
                            + "<p><strong>" + esc(variables, "client_name", "The client")
                            + "</strong> accepted your proposal for <strong>" + esc(variables, "job_title", "the project") + "</strong>.</p>";
            case "msg-from-freelancer-to-client" ->
                    "<h2>New Message from " + esc(variables, "freelancer_name", "a Freelancer") + "</h2>"
                            + "<p>Hello " + esc(variables, "client_name", "there") + ",</p>"
                            + "<p>Message preview: <em>" + esc(variables, "message_preview", "") + "</em></p>";
            case "msg-from-client-to-freelancer" ->
                    "<h2>New Message from " + esc(variables, "client_name", "a Client") + "</h2>"
                            + "<p>Hello " + esc(variables, "freelancer_name", "there") + ",</p>"
                            + "<p>Message preview: <em>" + esc(variables, "message_preview", "") + "</em></p>";
            default ->
                    "<p>Hello " + esc(variables, "name", "User") + ", this is a notification from NutzyCraft.</p>";
        };
    }

    private String generateSubjectForTemplate(String templateName, Map<String, Object> variables) {
        return switch (templateName) {
            case "account-creation-freelancer", "account-creation-clients" -> "Welcome to NutzyCraft!";
            case "freelancer-give-proposal" -> "New Proposal for Your Project";
            case "client-accept-proposal" -> "Your Proposal Was Accepted!";
            case "msg-from-freelancer-to-client", "msg-from-client-to-freelancer" -> "New Message on NutzyCraft";
            default -> "NutzyCraft Notification";
        };
    }
}
