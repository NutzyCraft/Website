package com.nutzycraft.backend.service;

import com.nutzycraft.backend.entity.Notification;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.NotificationRepository;
import com.nutzycraft.backend.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Centralizes in-app Notification creation and optional Resend template email dispatch.
 * Failures in email delivery are caught and logged so committed transactions are never rolled back.
 */
@Service
@Slf4j
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired(required = false)
    private EmailNotificationService emailNotificationService;

    @Value("${app.admin.email:nutzycraft@gmail.com}")
    private String adminEmail;

    public void notifyUser(
            User recipient,
            String title,
            String message,
            String type,
            String link,
            String emailTemplate,
            Map<String, Object> emailVariables) {
        if (recipient == null) {
            return;
        }
        try {
            Notification notification = new Notification();
            notification.setRecipient(recipient);
            notification.setTitle(title);
            notification.setMessage(message);
            notification.setType(type);
            notification.setLink(link);
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.warn("Failed to save notification '{}' for user {}: {}", title, recipient.getId(), e.getMessage());
        }
        sendEmailSafely(recipient.getEmail(), emailTemplate, emailVariables);
    }

    public void notifyAdmin(
            String title,
            String message,
            String type,
            String link,
            String emailTemplate,
            Map<String, Object> emailVariables) {
        if (adminEmail == null || adminEmail.isBlank()) {
            return;
        }
        String trimmedAdminEmail = adminEmail.trim();
        try {
            userRepository.findByEmail(trimmedAdminEmail).ifPresent(adminUser -> {
                Notification notification = new Notification();
                notification.setRecipient(adminUser);
                notification.setTitle(title);
                notification.setMessage(message);
                notification.setType(type);
                notification.setLink(link);
                notificationRepository.save(notification);
            });
        } catch (Exception e) {
            log.warn("Failed to save admin notification '{}': {}", title, e.getMessage());
        }
        sendEmailSafely(trimmedAdminEmail, emailTemplate, emailVariables);
    }

    private void sendEmailSafely(String recipientEmail, String templateName, Map<String, Object> variables) {
        if (emailNotificationService == null
                || recipientEmail == null || recipientEmail.isBlank()
                || templateName == null || templateName.isBlank()) {
            return;
        }
        try {
            emailNotificationService.sendTemplateEmail(recipientEmail, templateName,
                    variables != null ? variables : Map.of());
        } catch (Exception e) {
            log.warn("Failed to dispatch email template '{}' to {}: {}", templateName, recipientEmail, e.getMessage());
        }
    }
}
