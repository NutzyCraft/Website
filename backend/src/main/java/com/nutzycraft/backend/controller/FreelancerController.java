package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.FreelancerDTO;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.security.CurrentUser;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/freelancers")
public class FreelancerController {

    @Autowired
    private FreelancerRepository freelancerRepository;

    // List all or search (public-safe DTO without bank details or email)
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
                .map(f -> FreelancerDTO.fromEntity(f, false))
                .collect(Collectors.toList());
    }

    // Get specific public profile (email only exposed to ADMIN)
    @GetMapping("/{id}")
    public FreelancerDTO getFreelancer(@PathVariable Long id) {
        Freelancer freelancer = freelancerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));
        return FreelancerDTO.fromEntity(freelancer, CurrentUser.isAdmin());
    }

    @GetMapping("/user/{userId}")
    public FreelancerDTO getFreelancerByUserId(@PathVariable Long userId) {
        Freelancer freelancer = freelancerRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Freelancer profile not found for user id: " + userId));
        return FreelancerDTO.fromEntity(freelancer, CurrentUser.isAdmin());
    }

    @GetMapping("/me")
    public FreelancerMyProfileDTO getMyProfile() {
        Freelancer freelancer = freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));
        return FreelancerMyProfileDTO.fromEntity(freelancer);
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
        if (updatedFreelancer.getProfileImage() != null)
            existing.setProfileImage(updatedFreelancer.getProfileImage());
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
