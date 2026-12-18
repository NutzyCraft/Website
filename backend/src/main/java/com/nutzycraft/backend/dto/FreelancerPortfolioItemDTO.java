package com.nutzycraft.backend.dto;

import com.nutzycraft.backend.entity.FreelancerPortfolioItem;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class FreelancerPortfolioItemDTO {

    private Long id;
    private String title;
    private String description;
    private String imageUrl;
    private String projectUrl;
    private String techStack;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static FreelancerPortfolioItemDTO fromEntity(FreelancerPortfolioItem item) {
        FreelancerPortfolioItemDTO dto = new FreelancerPortfolioItemDTO();
        dto.setId(item.getId());
        dto.setTitle(item.getTitle());
        dto.setDescription(item.getDescription());
        dto.setImageUrl(item.getImageUrl());
        dto.setProjectUrl(item.getProjectUrl());
        dto.setTechStack(item.getTechStack());
        dto.setCreatedAt(item.getCreatedAt());
        dto.setUpdatedAt(item.getUpdatedAt());
        return dto;
    }

    @Data
    public static class FreelancerPortfolioItemRequest {
        private String title;
        private String description;
        private String imageUrl;
        private String projectUrl;
        private String techStack;
    }
}
