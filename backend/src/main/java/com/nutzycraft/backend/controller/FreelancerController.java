package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.FreelancerDTO;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Notification;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.NotificationRepository;
import com.nutzycraft.backend.repository.UserRepository;
import com.nutzycraft.backend.security.CurrentUser;
import com.nutzycraft.backend.service.FileUploadService;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/freelancers")
@Slf4j
public class FreelancerController {

    private static final int MAX_KYC_FIELD_LENGTH = 100;

    @Autowired
    private FreelancerRepository freelancerRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private FileUploadService fileUploadService;

    @Autowired(required = false)
    private com.nutzycraft.backend.service.EmailNotificationService emailNotificationService;

    @Value("${app.admin.email}")
    private String adminEmail;

    // List all or search (ONLY admin-approved KYC freelancers are publicly listed)
    @GetMapping
    public List<FreelancerDTO> getFreelancers(@RequestParam(required = false) String query) {
        List<Freelancer> results;
        if (query != null && !query.isEmpty()) {
            List<Freelancer> byTitle = freelancerRepository.findByTitleContainingIgnoreCase(query);
            List<Freelancer> bySkill = freelancerRepository.findBySkillsContaining(query);
            results = Stream.concat(byTitle.stream(), bySkill.stream())
                    .distinct()
                    .collect(Collectors.toList());
        } else {
            results = freelancerRepository.findAll();
        }
        return results.stream()
                .filter(Freelancer::isKycApproved)
                .map(f -> FreelancerDTO.fromEntity(f, false))
                .collect(Collectors.toList());
    }

    // Get specific profile (only public once KYC is APPROVED; owner and ADMIN can always view)
    @GetMapping("/{id}")
    public FreelancerDTO getFreelancer(@PathVariable Long id) {
        Freelancer freelancer = freelancerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));
        ensureVisibleProfile(freelancer);
        return FreelancerDTO.fromEntity(freelancer, CurrentUser.isAdmin());
    }

    @GetMapping("/user/{userId}")
    public FreelancerDTO getFreelancerByUserId(@PathVariable Long userId) {
        Freelancer freelancer = freelancerRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Freelancer profile not found for user id: " + userId));
        ensureVisibleProfile(freelancer);
        return FreelancerDTO.fromEntity(freelancer, CurrentUser.isAdmin());
    }

    private void ensureVisibleProfile(Freelancer freelancer) {
        if (freelancer.isKycApproved() || isOwnerOrAdmin(freelancer)) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer profile is not publicly available");
    }

    private boolean isOwnerOrAdmin(Freelancer freelancer) {
        if (CurrentUser.isAdmin()) {
            return true;
        }
        String email = CurrentUser.optionalEmail();
        return email != null
                && freelancer.getUser() != null
                && freelancer.getUser().getEmail() != null
                && freelancer.getUser().getEmail().equalsIgnoreCase(email);
    }

    @GetMapping("/me")
    public FreelancerMyProfileDTO getMyProfile() {
        Freelancer freelancer = freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));
        return FreelancerMyProfileDTO.fromEntity(freelancer);
    }

    @PostMapping("/me/kyc")
    public FreelancerMyProfileDTO submitKyc(@RequestBody KycSubmitRequest request) {
        Freelancer existing = freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));

        if (existing.isKycApproved()) {
            throw new IllegalArgumentException("Your identity is already verified.");
        }
        if (request == null) {
            throw new IllegalArgumentException("KYC submission details are required.");
        }

        String docType = request.getDocumentType() != null ? request.getDocumentType().trim() : "";
        String docNumber = request.getDocumentNumber() != null ? request.getDocumentNumber().trim() : "";
        String docKey = request.getDocumentKey() != null ? request.getDocumentKey().trim() : "";

        if (docType.isEmpty() || docType.length() > MAX_KYC_FIELD_LENGTH) {
            throw new IllegalArgumentException("Please select a valid document type.");
        }
        if (docNumber.isEmpty() || docNumber.length() > MAX_KYC_FIELD_LENGTH) {
            throw new IllegalArgumentException("Please enter a valid document number.");
        }
        if (docKey.isEmpty()
                || !docKey.startsWith("kyc/")
                || docKey.contains("..")
                || docKey.contains("\\")
                || docKey.length() > 512) {
            throw new IllegalArgumentException("Invalid document upload reference.");
        }

        String previousKey = existing.getKycDocumentKey();

        existing.setKycStatus(Freelancer.KYC_PENDING);
        existing.setKycDocumentType(docType);
        existing.setKycDocumentNumber(docNumber);
        existing.setKycDocumentKey(docKey);
        existing.setKycSubmittedAt(LocalDateTime.now());
        existing.setKycReviewedAt(null);
        existing.setKycRejectionReason(null);

        Freelancer saved = freelancerRepository.save(existing);

        if (previousKey != null && !previousKey.isBlank() && !Objects.equals(previousKey, docKey)) {
            try {
                fileUploadService.deletePrivateFile(previousKey);
            } catch (Exception e) {
                log.warn("Failed to delete replaced KYC document {}: {}", previousKey, e.getMessage());
            }
        }

        // Notify admin of new KYC submission
        if (adminEmail != null && !adminEmail.isBlank()) {
            String trimmedAdminEmail = adminEmail.trim();
            String freelancerName = (saved.getUser() != null && saved.getUser().getFullName() != null)
                    ? saved.getUser().getFullName()
                    : "A freelancer";
            userRepository.findByEmail(trimmedAdminEmail).ifPresent(adminUser -> {
                Notification notification = new Notification();
                notification.setRecipient(adminUser);
                notification.setTitle("New KYC Verification Submitted");
                notification.setMessage(freelancerName + " submitted " + docType + " for identity verification.");
                notification.setType("INFO");
                notification.setLink("/admin/kyc");
                notificationRepository.save(notification);
            });
            if (emailNotificationService != null) {
                emailNotificationService.sendTemplateEmail(
                        trimmedAdminEmail,
                        "kyc-submitted-admin",
                        java.util.Map.of(
                                "freelancer_name", freelancerName,
                                "document_type", docType
                        )
                );
            }
        }

        return FreelancerMyProfileDTO.fromEntity(saved);
    }

    @PutMapping("/me/kyc/dismiss-banner")
    public FreelancerMyProfileDTO dismissKycBanner() {
        Freelancer existing = freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));
        existing.setKycBannerDismissed(true);
        return FreelancerMyProfileDTO.fromEntity(freelancerRepository.save(existing));
    }

    @PutMapping("/me")
    public FreelancerMyProfileDTO updateMyProfile(@RequestBody FreelancerUpdateRequest updatedFreelancer) {
        Freelancer existing = freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));

        if (updatedFreelancer.getTitle() != null)
            existing.setTitle(updatedFreelancer.getTitle());
        if (updatedFreelancer.getBio() != null)
            existing.setBio(updatedFreelancer.getBio());
        if (updatedFreelancer.getHourlyRate() != null)
            existing.setHourlyRate(updatedFreelancer.getHourlyRate());
        if (updatedFreelancer.getSkills() != null)
            existing.setSkills(updatedFreelancer.getSkills());
        if (updatedFreelancer.getLanguages() != null)
            existing.setLanguages(updatedFreelancer.getLanguages());
        if (updatedFreelancer.getWorkStyle() != null)
            existing.setWorkStyle(updatedFreelancer.getWorkStyle());
        if (updatedFreelancer.getProfileImage() != null) {
            existing.setProfileImage(updatedFreelancer.getProfileImage());
            if (existing.getUser() != null) {
                existing.getUser().setProfilePictureUrl(updatedFreelancer.getProfileImage());
                userRepository.save(existing.getUser());
            }
        }
        if (updatedFreelancer.getBannerImage() != null)
            existing.setBannerImage(updatedFreelancer.getBannerImage());

        // Bank account details for subcontractor payouts
        if (updatedFreelancer.getBankName() != null)
            existing.setBankName(updatedFreelancer.getBankName().trim());
        if (updatedFreelancer.getBankBranchCode() != null)
            existing.setBankBranchCode(updatedFreelancer.getBankBranchCode().trim());
        if (updatedFreelancer.getBankAccountName() != null)
            existing.setBankAccountName(updatedFreelancer.getBankAccountName().trim());
        if (updatedFreelancer.getBankAccountNumber() != null)
            existing.setBankAccountNumber(updatedFreelancer.getBankAccountNumber().trim());

        if (updatedFreelancer.getUser() != null && updatedFreelancer.getUser().getFullName() != null) {
            User user = existing.getUser();
            user.setFullName(updatedFreelancer.getUser().getFullName().trim());
        }

        return FreelancerMyProfileDTO.fromEntity(freelancerRepository.save(existing));
    }

    @DeleteMapping("/me/photo")
    public FreelancerMyProfileDTO deleteMyPhoto() {
        Freelancer existing = freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));

        existing.setProfileImage(null);
        existing.getUser().setProfilePictureUrl(null);

        return FreelancerMyProfileDTO.fromEntity(freelancerRepository.save(existing));
    }

    @Data
    public static class KycSubmitRequest {
        private String documentType;
        private String documentNumber;
        private String documentKey;
    }

    @Data
    public static class FreelancerUpdateRequest {
        private String title;
        private String bio;
        private Double hourlyRate;
        private List<String> skills;
        private String languages;
        private String workStyle;
        private String profileImage;
        private String bannerImage;
        private String bankName;
        private String bankBranchCode;
        private String bankAccountName;
        private String bankAccountNumber;
        private UserNameUpdate user;

        @Data
        public static class UserNameUpdate {
            private String fullName;
        }
    }

    @Data
    public static class FreelancerMyProfileDTO {
        private Long id;
        private String title;
        private String bio;
        private Double hourlyRate;
        private String profileImage;
        private String bannerImage;
        private List<String> skills;
        private String languages;
        private String workStyle;
        private Double rating;
        private String bankName;
        private String bankBranchCode;
        private String bankAccountName;
        private String bankAccountNumber;
        private String kycStatus;
        private boolean kycVerified;
        private String kycDocumentType;
        private String kycDocumentNumber;
        private LocalDateTime kycSubmittedAt;
        private LocalDateTime kycReviewedAt;
        private String kycRejectionReason;
        private boolean kycBannerDismissed;
        private com.nutzycraft.backend.dto.UserSummaryDTO user;

        public static FreelancerMyProfileDTO fromEntity(Freelancer f) {
            FreelancerMyProfileDTO dto = new FreelancerMyProfileDTO();
            dto.setId(f.getId());
            dto.setTitle(f.getTitle());
            dto.setBio(f.getBio());
            dto.setHourlyRate(f.getHourlyRate());
            dto.setProfileImage(f.getProfileImage());
            dto.setBannerImage(f.getBannerImage());
            dto.setSkills(f.getSkills());
            dto.setLanguages(f.getLanguages());
            dto.setWorkStyle(f.getWorkStyle());
            dto.setRating(f.getRating());
            dto.setBankName(f.getBankName());
            dto.setBankBranchCode(f.getBankBranchCode());
            dto.setBankAccountName(f.getBankAccountName());
            dto.setBankAccountNumber(f.getBankAccountNumber());
            dto.setKycStatus(f.getEffectiveKycStatus());
            dto.setKycVerified(f.isKycApproved());
            dto.setKycDocumentType(f.getKycDocumentType());
            dto.setKycDocumentNumber(f.getKycDocumentNumber());
            dto.setKycSubmittedAt(f.getKycSubmittedAt());
            dto.setKycReviewedAt(f.getKycReviewedAt());
            dto.setKycRejectionReason(f.getKycRejectionReason());
            dto.setKycBannerDismissed(f.isKycBannerDismissed());
            if (f.getUser() != null) {
                com.nutzycraft.backend.dto.UserSummaryDTO u = new com.nutzycraft.backend.dto.UserSummaryDTO();
                u.setId(f.getUser().getId());
                u.setFullName(f.getUser().getFullName());
                u.setEmail(f.getUser().getEmail());
                u.setProfilePictureUrl(f.getUser().getProfilePictureUrl());
                dto.setUser(u);
            }
            return dto;
        }
    }
}
