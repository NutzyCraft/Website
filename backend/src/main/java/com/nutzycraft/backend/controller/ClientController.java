package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.UserSummaryDTO;
import com.nutzycraft.backend.entity.Client;
import com.nutzycraft.backend.repository.ClientRepository;
import com.nutzycraft.backend.security.CurrentUser;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/clients")
public class ClientController {

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private com.nutzycraft.backend.repository.JobRepository jobRepository;

    @Autowired
    private com.nutzycraft.backend.repository.TransactionRepository transactionRepository;

    @Autowired
    private com.nutzycraft.backend.repository.UserRepository userRepository;

    @GetMapping("/me")
    public org.springframework.http.ResponseEntity<?> getMyProfile() {
        try {
            String email = CurrentUser.email();
            Client client = clientRepository.findByUser_Email(email)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Client profile not found"));

            long totalHires = jobRepository.countByClient_EmailAndFreelancerIsNotNull(email);
            Double totalSpent = transactionRepository.calculateTotalSpentByUser(email);
            Double avgRating = jobRepository.getAverageRatingForClient(email);

            return org.springframework.http.ResponseEntity.ok(new com.nutzycraft.backend.dto.ClientProfileDTO(
                    client,
                    totalHires,
                    totalSpent != null ? totalSpent : 0.0,
                    (client.getUser() != null && client.getUser().getCreatedAt() != null)
                            ? client.getUser().getCreatedAt().getYear()
                            : 2026,
                    avgRating != null ? avgRating : 0.0));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return org.springframework.http.ResponseEntity.status(500)
                    .body(java.util.Collections.singletonMap("message", "Error fetching profile"));
        }
    }

    @GetMapping("/{id}")
    public ClientPublicDTO getClientById(@PathVariable @NonNull Long id) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Client not found"));
        return ClientPublicDTO.fromEntity(client, CurrentUser.isAdmin());
    }

    @GetMapping("/user/{userId}")
    public ClientPublicDTO getClientByUserId(@PathVariable Long userId) {
        Client client = clientRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Client profile not found for user id: " + userId));
        return ClientPublicDTO.fromEntity(client, CurrentUser.isAdmin());
    }

    @PutMapping("/me")
    public Client updateMyProfile(@RequestBody ClientUpdateRequest updatedClient) {
        Client existing = clientRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Client profile not found"));

        existing.setCompanyName(updatedClient.getCompanyName());
        existing.setDescription(updatedClient.getDescription());
        existing.setWebsite(updatedClient.getWebsite());
        existing.setIndustry(updatedClient.getIndustry());
        existing.setContactPerson(updatedClient.getContactPerson());
        existing.setBillingAddress(updatedClient.getBillingAddress());
        if (updatedClient.getProfileImage() != null) {
            existing.setProfileImage(updatedClient.getProfileImage());
            if (existing.getUser() != null) {
                existing.getUser().setProfilePictureUrl(updatedClient.getProfileImage());
                userRepository.save(existing.getUser());
            }
        }
        if (updatedClient.getBannerImage() != null) {
            existing.setBannerImage(updatedClient.getBannerImage());
        }

        return clientRepository.save(existing);
    }

    @Data
    public static class ClientUpdateRequest {
        private String companyName;
        private String description;
        private String website;
        private String industry;
        private String contactPerson;
        private String billingAddress;
        private String profileImage;
        private String bannerImage;
    }

    @Data
    public static class ClientPublicDTO {
        private Long id;
        private String companyName;
        private String industry;
        private String website;
        private String contactPerson;
        private String billingAddress;
        private String description;
        private String profileImage;
        private String bannerImage;
        private UserSummaryDTO user;

        public static ClientPublicDTO fromEntity(Client c, boolean includePrivate) {
            ClientPublicDTO dto = new ClientPublicDTO();
            dto.setId(c.getId());
            dto.setCompanyName(c.getCompanyName());
            dto.setIndustry(c.getIndustry());
            dto.setWebsite(c.getWebsite());
            dto.setDescription(c.getDescription());
            dto.setProfileImage(c.getProfileImage());
            dto.setBannerImage(c.getBannerImage());
            if (includePrivate) {
                dto.setContactPerson(c.getContactPerson());
                dto.setBillingAddress(c.getBillingAddress());
            }
            if (c.getUser() != null) {
                UserSummaryDTO u = new UserSummaryDTO();
                u.setId(c.getUser().getId());
                u.setFullName(c.getUser().getDisplayName());
                u.setProfilePictureUrl(c.getUser().getProfilePictureUrl());
                if (includePrivate) {
                    u.setEmail(c.getUser().getEmail());
                }
                dto.setUser(u);
            }
            return dto;
        }
    }
}
