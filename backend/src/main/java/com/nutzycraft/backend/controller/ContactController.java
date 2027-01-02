package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.ContactDTO;
import com.nutzycraft.backend.model.ContactMessage;
import com.nutzycraft.backend.repository.ContactMessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/contact")
public class ContactController {

    @Autowired
    private ContactMessageRepository contactMessageRepository;

    @Autowired(required = false)
    private com.nutzycraft.backend.service.NotificationService notificationService;

    @PostMapping
    public ResponseEntity<?> submitContactForm(@RequestBody ContactDTO contactDTO) {
        try {
            ContactMessage message = new ContactMessage();
            message.setRole(contactDTO.getRole());
            message.setName(contactDTO.getName());
            message.setEmail(contactDTO.getEmail());
            message.setCategory(contactDTO.getCategory());
            message.setMessage(contactDTO.getMessage());

            contactMessageRepository.save(message);

            if (notificationService != null) {
                String senderName = (contactDTO.getName() != null && !contactDTO.getName().isBlank())
                        ? contactDTO.getName().trim() : "A visitor";
                String senderEmail = (contactDTO.getEmail() != null && !contactDTO.getEmail().isBlank())
                        ? contactDTO.getEmail().trim() : "Not provided";
                String senderRole = (contactDTO.getRole() != null && !contactDTO.getRole().isBlank())
                        ? contactDTO.getRole().trim() : "Visitor";
                String category = (contactDTO.getCategory() != null && !contactDTO.getCategory().isBlank())
                        ? contactDTO.getCategory().trim() : "General";
                String bodyText = (contactDTO.getMessage() != null && !contactDTO.getMessage().isBlank())
                        ? contactDTO.getMessage().trim() : "No message provided.";

                notificationService.notifyAdmin(
                        "New Contact Form Inquiry",
                        senderName + " (" + senderEmail + ") submitted a " + category + " inquiry.",
                        "INFO",
                        "/admin/support",
                        "contact-form-submitted-admin",
                        Map.of(
                                "sender_name", senderName,
                                "sender_email", senderEmail,
                                "sender_role", senderRole,
                                "category", category,
                                "message", bodyText
                        )
                );
            }

            return ResponseEntity
                    .ok(Map.of("message", "We have received your request. A support agent will contact you shortly."));
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Failed to submit request. Please try again."));
        }
    }
}
