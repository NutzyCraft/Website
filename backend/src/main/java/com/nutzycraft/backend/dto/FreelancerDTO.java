package com.nutzycraft.backend.dto;

import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.User;
import lombok.Data;
import java.util.List;

@Data
public class FreelancerDTO {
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
    private boolean kycVerified;
    private UserSummaryDTO user;

    public static FreelancerDTO fromEntity(Freelancer freelancer, boolean includeEmail) {
        FreelancerDTO dto = new FreelancerDTO();
        dto.setId(freelancer.getId());
        dto.setTitle(freelancer.getTitle());
        dto.setBio(freelancer.getBio());
        dto.setHourlyRate(freelancer.getHourlyRate());
        dto.setProfileImage(freelancer.getProfileImage());
        dto.setBannerImage(freelancer.getBannerImage());
        dto.setSkills(freelancer.getSkills());
        dto.setLanguages(freelancer.getLanguages());
        dto.setWorkStyle(freelancer.getWorkStyle());
        dto.setRating(freelancer.getRating());
        dto.setKycVerified(freelancer.isKycApproved());

        User u = freelancer.getUser();
        if (u != null) {
            UserSummaryDTO userDto = new UserSummaryDTO();
            userDto.setId(u.getId());
            userDto.setFullName(u.getDisplayName());
            userDto.setProfilePictureUrl(u.getProfilePictureUrl());
            if (includeEmail) {
                userDto.setEmail(u.getEmail());
            }
            dto.setUser(userDto);
        }
        return dto;
    }
}
