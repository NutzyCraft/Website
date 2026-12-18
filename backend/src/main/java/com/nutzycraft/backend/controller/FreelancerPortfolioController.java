package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.FreelancerPortfolioItemDTO;
import com.nutzycraft.backend.dto.FreelancerPortfolioItemDTO.FreelancerPortfolioItemRequest;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.FreelancerPortfolioItem;
import com.nutzycraft.backend.repository.FreelancerPortfolioItemRepository;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.security.CurrentUser;
import com.nutzycraft.backend.service.FileUploadService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api/freelancers")
@Slf4j
public class FreelancerPortfolioController {

    private static final int MAX_TITLE_LENGTH = 150;
    private static final int MAX_DESCRIPTION_LENGTH = 5000;
    private static final int MAX_TECH_STACK_LENGTH = 500;
    private static final int MAX_URL_LENGTH = 2048;

    @Autowired
    private FreelancerRepository freelancerRepository;

    @Autowired
    private FreelancerPortfolioItemRepository portfolioItemRepository;

    @Autowired
    private FileUploadService fileUploadService;

    @GetMapping("/me/portfolio")
    public List<FreelancerPortfolioItemDTO> getMyPortfolio() {
        Freelancer freelancer = getCurrentFreelancer();
        return portfolioItemRepository
                .findByFreelancer_IdOrderByCreatedAtDescIdDesc(freelancer.getId())
                .stream()
                .map(FreelancerPortfolioItemDTO::fromEntity)
                .toList();
    }

    @PostMapping("/me/portfolio")
    public ResponseEntity<FreelancerPortfolioItemDTO> createPortfolioItem(
            @RequestBody FreelancerPortfolioItemRequest request) {
        Freelancer freelancer = getCurrentFreelancer();

        FreelancerPortfolioItem item = new FreelancerPortfolioItem();
        item.setFreelancer(freelancer);
        applyValidatedRequest(item, request);

        FreelancerPortfolioItem saved = portfolioItemRepository.save(item);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(FreelancerPortfolioItemDTO.fromEntity(saved));
    }

    @PutMapping("/me/portfolio/{itemId}")
    public FreelancerPortfolioItemDTO updatePortfolioItem(
            @PathVariable Long itemId,
            @RequestBody FreelancerPortfolioItemRequest request) {
        Freelancer freelancer = getCurrentFreelancer();
        FreelancerPortfolioItem existing = portfolioItemRepository
                .findByIdAndFreelancer_Id(itemId, freelancer.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Portfolio item not found"));

        String previousImageUrl = existing.getImageUrl();
        applyValidatedRequest(existing, request);

        FreelancerPortfolioItem saved = portfolioItemRepository.save(existing);

        if (previousImageUrl != null && !Objects.equals(previousImageUrl, saved.getImageUrl())) {
            cleanupManagedImage(previousImageUrl);
        }

        return FreelancerPortfolioItemDTO.fromEntity(saved);
    }

    @DeleteMapping("/me/portfolio/{itemId}")
    public ResponseEntity<Void> deletePortfolioItem(@PathVariable Long itemId) {
        Freelancer freelancer = getCurrentFreelancer();
        FreelancerPortfolioItem existing = portfolioItemRepository
                .findByIdAndFreelancer_Id(itemId, freelancer.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Portfolio item not found"));

        String imageUrlToCleanup = existing.getImageUrl();
        portfolioItemRepository.delete(existing);
        cleanupManagedImage(imageUrlToCleanup);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{freelancerId}/portfolio")
    public List<FreelancerPortfolioItemDTO> getFreelancerPortfolio(@PathVariable Long freelancerId) {
        Freelancer freelancer = freelancerRepository.findById(freelancerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer not found"));
        ensureVisibleFreelancer(freelancer);
        return portfolioItemRepository
                .findByFreelancer_IdOrderByCreatedAtDescIdDesc(freelancerId)
                .stream()
                .map(FreelancerPortfolioItemDTO::fromEntity)
                .toList();
    }

    @GetMapping("/user/{userId}/portfolio")
    public List<FreelancerPortfolioItemDTO> getFreelancerPortfolioByUserId(@PathVariable Long userId) {
        Freelancer freelancer = freelancerRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Freelancer profile not found for user id: " + userId));
        ensureVisibleFreelancer(freelancer);
        return portfolioItemRepository
                .findByFreelancer_User_IdOrderByCreatedAtDescIdDesc(userId)
                .stream()
                .map(FreelancerPortfolioItemDTO::fromEntity)
                .toList();
    }

    private void ensureVisibleFreelancer(Freelancer freelancer) {
        if (freelancer.isKycApproved() || CurrentUser.isAdmin()) {
            return;
        }
        String email = CurrentUser.optionalEmail();
        boolean isOwner = email != null
                && freelancer.getUser() != null
                && freelancer.getUser().getEmail() != null
                && freelancer.getUser().getEmail().equalsIgnoreCase(email);
        if (!isOwner) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Freelancer profile is not publicly available");
        }
    }

    private Freelancer getCurrentFreelancer() {
        return freelancerRepository.findByUser_Email(CurrentUser.email())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Freelancer profile not found"));
    }

    private void applyValidatedRequest(FreelancerPortfolioItem item, FreelancerPortfolioItemRequest request) {
        if (request == null || request.getTitle() == null || request.getTitle().isBlank()) {
            throw new IllegalArgumentException("Project title is required");
        }

        String title = request.getTitle().trim();
        if (title.length() > MAX_TITLE_LENGTH) {
            throw new IllegalArgumentException("Project title must be " + MAX_TITLE_LENGTH + " characters or fewer");
        }

        String description = normalizeOptionalText(request.getDescription());
        if (description != null && description.length() > MAX_DESCRIPTION_LENGTH) {
            throw new IllegalArgumentException(
                    "Description must be " + MAX_DESCRIPTION_LENGTH + " characters or fewer");
        }

        String techStack = normalizeOptionalText(request.getTechStack());
        if (techStack != null && techStack.length() > MAX_TECH_STACK_LENGTH) {
            throw new IllegalArgumentException(
                    "Tech stack / tags must be " + MAX_TECH_STACK_LENGTH + " characters or fewer");
        }

        String imageUrl = validateOptionalHttpUrl(request.getImageUrl(), "Image URL");
        String projectUrl = validateOptionalHttpUrl(request.getProjectUrl(), "Project link");

        item.setTitle(title);
        item.setDescription(description);
        item.setTechStack(techStack);
        item.setImageUrl(imageUrl);
        item.setProjectUrl(projectUrl);
    }

    private String normalizeOptionalText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String validateOptionalHttpUrl(String rawUrl, String fieldLabel) {
        String trimmed = normalizeOptionalText(rawUrl);
        if (trimmed == null) {
            return null;
        }
        if (trimmed.length() > MAX_URL_LENGTH) {
            throw new IllegalArgumentException(fieldLabel + " is too long");
        }
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null
                    || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))
                    || host == null || host.isBlank()) {
                throw new IllegalArgumentException(fieldLabel + " must be a valid http:// or https:// URL");
            }
            return trimmed;
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(fieldLabel + " must be a valid http:// or https:// URL");
        }
    }

    private void cleanupManagedImage(String imageUrl) {
        if (!fileUploadService.isManagedPublicUrl(imageUrl)) {
            return;
        }
        try {
            fileUploadService.deletePublicFileByUrl(imageUrl);
        } catch (Exception e) {
            log.warn("Failed to delete unused portfolio image from storage: {}", e.getMessage());
        }
    }
}
