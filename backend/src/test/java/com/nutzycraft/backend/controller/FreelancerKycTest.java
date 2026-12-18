package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.controller.FreelancerController.KycSubmitRequest;
import com.nutzycraft.backend.controller.ProposalController.ProposalRequest;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Notification;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.NotificationRepository;
import com.nutzycraft.backend.repository.UserRepository;
import com.nutzycraft.backend.service.AdminService;
import com.nutzycraft.backend.service.FileUploadService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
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
class FreelancerKycTest {

    @Mock private FreelancerRepository freelancerRepository;
    @Mock private UserRepository userRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private FileUploadService fileUploadService;

    private void authAs(String email) {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .claim("email", email)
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
    void submitKyc_setsPendingAndNotifiesAdminAndCleansUpOldKey() {
        FreelancerController controller = new FreelancerController();
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);
        ReflectionTestUtils.setField(controller, "userRepository", userRepository);
        ReflectionTestUtils.setField(controller, "notificationRepository", notificationRepository);
        ReflectionTestUtils.setField(controller, "fileUploadService", fileUploadService);
        ReflectionTestUtils.setField(controller, "adminEmail", "admin@nutzycraft.com");

        User freelancerUser = new User();
        freelancerUser.setId(2L);
        freelancerUser.setEmail("dev@example.com");
        freelancerUser.setFullName("Jane Dev");

        Freelancer existing = new Freelancer();
        existing.setId(10L);
        existing.setUser(freelancerUser);
        existing.setKycStatus(Freelancer.KYC_REJECTED);
        existing.setKycDocumentKey("kyc/old-id.png");

        User adminUser = new User();
        adminUser.setId(1L);
        adminUser.setEmail("admin@nutzycraft.com");

        when(freelancerRepository.findByUser_Email("dev@example.com")).thenReturn(Optional.of(existing));
        when(freelancerRepository.save(any(Freelancer.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByEmail("admin@nutzycraft.com")).thenReturn(Optional.of(adminUser));

        authAs("dev@example.com");

        KycSubmitRequest req = new KycSubmitRequest();
        req.setDocumentType("National ID Card");
        req.setDocumentNumber("199912345678");
        req.setDocumentKey("kyc/new-id.png");

        var dto = controller.submitKyc(req);

        assertEquals(Freelancer.KYC_PENDING, dto.getKycStatus());
        assertFalse(dto.isKycVerified());
        assertEquals("National ID Card", dto.getKycDocumentType());
        assertEquals("199912345678", dto.getKycDocumentNumber());
        verify(fileUploadService).deletePrivateFile("kyc/old-id.png");

        ArgumentCaptor<Notification> notifCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notifCaptor.capture());
        assertEquals(adminUser, notifCaptor.getValue().getRecipient());
        assertEquals("/admin/kyc", notifCaptor.getValue().getLink());
    }

    @Test
    void submitKyc_rejectsInvalidKeyAndAlreadyApproved() {
        FreelancerController controller = new FreelancerController();
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);

        Freelancer pending = new Freelancer();
        pending.setId(10L);
        pending.setKycStatus(Freelancer.KYC_NOT_SUBMITTED);
        when(freelancerRepository.findByUser_Email("dev@example.com")).thenReturn(Optional.of(pending));
        authAs("dev@example.com");

        KycSubmitRequest traversal = new KycSubmitRequest();
        traversal.setDocumentType("Passport");
        traversal.setDocumentNumber("N123");
        traversal.setDocumentKey("kyc/../secret.txt");
        assertThrows(IllegalArgumentException.class, () -> controller.submitKyc(traversal));

        pending.setKycStatus(Freelancer.KYC_APPROVED);
        KycSubmitRequest valid = new KycSubmitRequest();
        valid.setDocumentType("Passport");
        valid.setDocumentNumber("N123");
        valid.setDocumentKey("kyc/new.png");
        assertThrows(IllegalArgumentException.class, () -> controller.submitKyc(valid));
    }

    @Test
    void getFreelancers_excludesUnapprovedProfiles() {
        FreelancerController controller = new FreelancerController();
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);

        Freelancer approved = new Freelancer();
        approved.setId(1L);
        approved.setKycStatus(Freelancer.KYC_APPROVED);

        Freelancer pending = new Freelancer();
        pending.setId(2L);
        pending.setKycStatus(Freelancer.KYC_PENDING);

        Freelancer notSubmitted = new Freelancer();
        notSubmitted.setId(3L);
        notSubmitted.setKycStatus(null);

        when(freelancerRepository.findAll()).thenReturn(List.of(approved, pending, notSubmitted));

        var list = controller.getFreelancers(null);
        assertEquals(1, list.size());
        assertEquals(1L, list.get(0).getId());
        assertTrue(list.get(0).isKycVerified());
    }

    @Test
    void getFreelancer_hidesUnapprovedFromOthersButAllowsOwner() {
        FreelancerController controller = new FreelancerController();
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);

        User ownerUser = new User();
        ownerUser.setId(2L);
        ownerUser.setEmail("owner@example.com");
        ownerUser.setFullName("Owner");

        Freelancer pending = new Freelancer();
        pending.setId(10L);
        pending.setUser(ownerUser);
        pending.setKycStatus(Freelancer.KYC_PENDING);

        when(freelancerRepository.findById(10L)).thenReturn(Optional.of(pending));

        // Anonymous visitor -> 404
        SecurityContextHolder.clearContext();
        ResponseStatusException anonEx = assertThrows(ResponseStatusException.class, () -> controller.getFreelancer(10L));
        assertEquals(HttpStatus.NOT_FOUND, anonEx.getStatusCode());

        // Another user -> 404
        authAs("other@example.com");
        ResponseStatusException otherEx = assertThrows(ResponseStatusException.class, () -> controller.getFreelancer(10L));
        assertEquals(HttpStatus.NOT_FOUND, otherEx.getStatusCode());

        // Owner -> allowed
        authAs("owner@example.com");
        var dto = controller.getFreelancer(10L);
        assertEquals(10L, dto.getId());
        assertFalse(dto.isKycVerified());
    }

    @Test
    void approveAndRejectKyc_updateStatusAndNotifyFreelancer() {
        AdminService adminService = new AdminService();
        ReflectionTestUtils.setField(adminService, "freelancerRepository", freelancerRepository);
        ReflectionTestUtils.setField(adminService, "notificationRepository", notificationRepository);
        ReflectionTestUtils.setField(adminService, "fileUploadService", fileUploadService);

        User user = new User();
        user.setId(5L);
        user.setEmail("f@example.com");
        user.setFullName("Alex");

        Freelancer f = new Freelancer();
        f.setId(11L);
        f.setUser(user);
        f.setKycStatus(Freelancer.KYC_PENDING);
        f.setKycDocumentType("Passport");
        f.setKycDocumentNumber("P123");
        f.setKycDocumentKey("kyc/p.png");

        when(freelancerRepository.findById(11L)).thenReturn(Optional.of(f));
        when(freelancerRepository.save(any(Freelancer.class))).thenAnswer(inv -> inv.getArgument(0));
        when(fileUploadService.generatePresignedGetUrl("kyc/p.png")).thenReturn("https://signed.example.com/p.png");

        var approved = adminService.approveKyc(11L);
        assertEquals(Freelancer.KYC_APPROVED, approved.getKycStatus());
        assertEquals("https://signed.example.com/p.png", approved.getDocumentUrl());
        assertNull(approved.getRejectionReason());

        var rejected = adminService.rejectKyc(11L, "Blurry photo");
        assertEquals(Freelancer.KYC_REJECTED, rejected.getKycStatus());
        assertEquals("Blurry photo", rejected.getRejectionReason());

        verify(notificationRepository, times(2)).save(any(Notification.class));
    }

    @Test
    void createProposal_blocksUnverifiedFreelancer() {
        ProposalController controller = new ProposalController();
        ReflectionTestUtils.setField(controller, "userRepository", userRepository);
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);

        User u = new User();
        u.setId(3L);
        u.setEmail("newbie@example.com");
        u.setRole(User.Role.FREELANCER);

        Freelancer unverified = new Freelancer();
        unverified.setId(20L);
        unverified.setUser(u);
        unverified.setKycStatus(Freelancer.KYC_PENDING);

        when(userRepository.findByEmail("newbie@example.com")).thenReturn(Optional.of(u));
        when(freelancerRepository.findByUser_Email("newbie@example.com")).thenReturn(Optional.of(unverified));
        authAs("newbie@example.com");

        ProposalRequest req = new ProposalRequest();
        req.setJobId(100L);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> controller.createProposal(req));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void dismissKycBanner_persistsDismissedFlag() {
        FreelancerController controller = new FreelancerController();
        ReflectionTestUtils.setField(controller, "freelancerRepository", freelancerRepository);

        Freelancer verified = new Freelancer();
        verified.setId(12L);
        verified.setKycStatus(Freelancer.KYC_APPROVED);
        verified.setKycBannerDismissed(false);

        when(freelancerRepository.findByUser_Email("dev@example.com")).thenReturn(Optional.of(verified));
        when(freelancerRepository.save(any(Freelancer.class))).thenAnswer(inv -> inv.getArgument(0));
        authAs("dev@example.com");

        var dto = controller.dismissKycBanner();
        assertTrue(dto.isKycBannerDismissed());
        assertTrue(verified.isKycBannerDismissed());
    }
}
