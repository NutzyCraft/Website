package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.FreelancerPortfolioItemDTO.FreelancerPortfolioItemRequest;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.FreelancerPortfolioItem;
import com.nutzycraft.backend.repository.FreelancerPortfolioItemRepository;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.service.FileUploadService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FreelancerPortfolioControllerTest {

    @Mock private FreelancerRepository freelancerRepository;
    @Mock private FreelancerPortfolioItemRepository portfolioItemRepository;
    @Mock private FileUploadService fileUploadService;

    private FreelancerPortfolioController controller;
    private Freelancer owner;

    @BeforeEach
    void setUp() {
        controller = new FreelancerPortfolioController();
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);
        ReflectionTestUtils.setField(controller, "portfolioItemRepository", portfolioItemRepository);
        ReflectionTestUtils.setField(controller, "fileUploadService", fileUploadService);

        owner = new Freelancer();
        owner.setId(10L);

        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .claim("email", "artist@example.com")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createPortfolioItem_savesValidItem() {
        when(freelancerRepository.findByUser_Email("artist@example.com")).thenReturn(Optional.of(owner));
        when(portfolioItemRepository.save(any(FreelancerPortfolioItem.class))).thenAnswer(inv -> {
            FreelancerPortfolioItem item = inv.getArgument(0);
            item.setId(99L);
            return item;
        });

        FreelancerPortfolioItemRequest req = new FreelancerPortfolioItemRequest();
        req.setTitle("  Brand Identity  ");
        req.setDescription("Designed full identity kit");
        req.setImageUrl("https://cdn.example.com/work.png");
        req.setProjectUrl("https://example.com/case-study");
        req.setTechStack("Figma, Illustrator");

        var response = controller.createPortfolioItem(req);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(99L, response.getBody().getId());
        assertEquals("Brand Identity", response.getBody().getTitle());
        assertEquals("https://cdn.example.com/work.png", response.getBody().getImageUrl());
        assertEquals("https://example.com/case-study", response.getBody().getProjectUrl());
    }

    @Test
    void createPortfolioItem_rejectsBlankTitle() {
        when(freelancerRepository.findByUser_Email("artist@example.com")).thenReturn(Optional.of(owner));

        FreelancerPortfolioItemRequest req = new FreelancerPortfolioItemRequest();
        req.setTitle("   ");

        assertThrows(IllegalArgumentException.class, () -> controller.createPortfolioItem(req));
        verify(portfolioItemRepository, never()).save(any());
    }

    @Test
    void createPortfolioItem_rejectsJavascriptUrls() {
        when(freelancerRepository.findByUser_Email("artist@example.com")).thenReturn(Optional.of(owner));

        FreelancerPortfolioItemRequest badLink = new FreelancerPortfolioItemRequest();
        badLink.setTitle("Cool App");
        badLink.setProjectUrl("javascript:alert(1)");
        assertThrows(IllegalArgumentException.class, () -> controller.createPortfolioItem(badLink));

        FreelancerPortfolioItemRequest badImg = new FreelancerPortfolioItemRequest();
        badImg.setTitle("Cool App");
        badImg.setImageUrl("data:image/png;base64,abc");
        assertThrows(IllegalArgumentException.class, () -> controller.createPortfolioItem(badImg));
    }

    @Test
    void updatePortfolioItem_returnsNotFoundForOtherFreelancersItem() {
        when(freelancerRepository.findByUser_Email("artist@example.com")).thenReturn(Optional.of(owner));
        when(portfolioItemRepository.findByIdAndFreelancer_Id(55L, 10L)).thenReturn(Optional.empty());

        FreelancerPortfolioItemRequest req = new FreelancerPortfolioItemRequest();
        req.setTitle("Updated");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.updatePortfolioItem(55L, req));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    @Test
    void updatePortfolioItem_cleansUpReplacedManagedImage() {
        when(freelancerRepository.findByUser_Email("artist@example.com")).thenReturn(Optional.of(owner));
        FreelancerPortfolioItem existing = new FreelancerPortfolioItem();
        existing.setId(5L);
        existing.setFreelancer(owner);
        existing.setTitle("Old");
        existing.setImageUrl("https://s3.example.com/media/uploads/old.png");

        when(portfolioItemRepository.findByIdAndFreelancer_Id(5L, 10L)).thenReturn(Optional.of(existing));
        when(portfolioItemRepository.save(any(FreelancerPortfolioItem.class))).thenAnswer(inv -> inv.getArgument(0));
        when(fileUploadService.isManagedPublicUrl("https://s3.example.com/media/uploads/old.png")).thenReturn(true);

        FreelancerPortfolioItemRequest req = new FreelancerPortfolioItemRequest();
        req.setTitle("New");
        req.setImageUrl("https://s3.example.com/media/uploads/new.png");

        var updated = controller.updatePortfolioItem(5L, req);

        assertEquals("New", updated.getTitle());
        verify(fileUploadService).deletePublicFileByUrl("https://s3.example.com/media/uploads/old.png");
    }

    @Test
    void deletePortfolioItem_deletesRecordAndCleansUpManagedImage() {
        when(freelancerRepository.findByUser_Email("artist@example.com")).thenReturn(Optional.of(owner));
        FreelancerPortfolioItem existing = new FreelancerPortfolioItem();
        existing.setId(7L);
        existing.setFreelancer(owner);
        existing.setTitle("To Delete");
        existing.setImageUrl("https://s3.example.com/media/uploads/remove-me.png");

        when(portfolioItemRepository.findByIdAndFreelancer_Id(7L, 10L)).thenReturn(Optional.of(existing));
        when(fileUploadService.isManagedPublicUrl("https://s3.example.com/media/uploads/remove-me.png")).thenReturn(true);

        var res = controller.deletePortfolioItem(7L);

        assertEquals(HttpStatus.NO_CONTENT, res.getStatusCode());
        verify(portfolioItemRepository).delete(existing);
        verify(fileUploadService).deletePublicFileByUrl("https://s3.example.com/media/uploads/remove-me.png");
    }

    @Test
    void getFreelancerPortfolio_returnsNotFoundWhenFreelancerMissing() {
        when(freelancerRepository.findById(404L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.getFreelancerPortfolio(404L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    @Test
    void getFreelancerPortfolio_returnsItemsOrderedFromRepository() {
        owner.setKycStatus(Freelancer.KYC_APPROVED);
        FreelancerPortfolioItem item = new FreelancerPortfolioItem();
        item.setId(1L);
        item.setTitle("Mobile App");

        when(freelancerRepository.findById(10L)).thenReturn(Optional.of(owner));
        when(portfolioItemRepository.findByFreelancer_IdOrderByCreatedAtDescIdDesc(10L))
                .thenReturn(List.of(item));

        var result = controller.getFreelancerPortfolio(10L);

        assertEquals(1, result.size());
        assertEquals("Mobile App", result.get(0).getTitle());
    }
}
