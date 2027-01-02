package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.AdminDTOs;
import com.nutzycraft.backend.entity.SupportMessage;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.SupportMessageRepository;
import com.nutzycraft.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/support")
public class SupportController {

    @Autowired
    private SupportMessageRepository supportMessageRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired(required = false)
    private com.nutzycraft.backend.service.NotificationService notificationService;

    @PostMapping
    public ResponseEntity<String> createSupportMessage(@RequestBody AdminDTOs.CreateSupportDTO request) {
        User sender = userRepository.findByEmail(com.nutzycraft.backend.security.CurrentUser.email())
                .orElseThrow(() -> new RuntimeException("User not found"));

        SupportMessage message = new SupportMessage();
        message.setSender(sender);
        message.setSubject(request.getSubject());
        message.setMessage(request.getMessage());
        message.setStatus(SupportMessage.SupportStatus.OPEN);
        message.setCreatedAt(LocalDateTime.now());

        supportMessageRepository.save(message);

        if (notificationService != null) {
            String senderName = sender.getDisplayName();
            String senderRole = sender.getRole() != null ? sender.getRole().name() : "USER";
            String subjectText = (request.getSubject() != null && !request.getSubject().isBlank())
                    ? request.getSubject().trim() : "Support Request";
            String bodyText = (request.getMessage() != null && !request.getMessage().isBlank())
                    ? request.getMessage().trim() : "See Admin Support for details.";

            notificationService.notifyAdmin(
                    "New Support Ticket",
                    senderName + " submitted a support ticket: " + subjectText,
                    "INFO",
                    "/admin/support",
                    "support-ticket-submitted-admin",
                    java.util.Map.of(
                            "sender_name", senderName,
                            "sender_role", senderRole,
                            "subject", subjectText,
                            "message", bodyText
                    )
            );
        }

        return ResponseEntity.ok("Support message sent successfully");
    }
}
