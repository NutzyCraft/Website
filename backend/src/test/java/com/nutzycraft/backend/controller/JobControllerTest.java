package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.entity.Client;
import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.ClientRepository;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.SharedFileRepository;
import com.nutzycraft.backend.service.FileUploadService;
import org.junit.jupiter.api.AfterEach;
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
class JobControllerTest {

    @Mock private JobRepository jobRepository;
    @Mock private ClientRepository clientRepository;
    @Mock private SharedFileRepository sharedFileRepository;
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

    private JobController createController() {
        JobController controller = new JobController();
        ReflectionTestUtils.setField(controller, "jobRepository", jobRepository);
        ReflectionTestUtils.setField(controller, "clientRepository", clientRepository);
        ReflectionTestUtils.setField(controller, "sharedFileRepository", sharedFileRepository);
        ReflectionTestUtils.setField(controller, "fileUploadService", fileUploadService);
        return controller;
    }

    private Job createAssignedJob() {
        User client = new User();
        client.setId(1L);
        client.setEmail("client@example.com");
        client.setFullName("Client User");

        User freelancer = new User();
        freelancer.setId(2L);
        freelancer.setEmail("freelancer@example.com");
        freelancer.setFullName("Freelancer User");

        Job job = new Job();
        job.setId(10L);
        job.setTitle("Test Job");
        job.setStatus("IN_PROGRESS");
        job.setCurrentStep(1);
        job.setClient(client);
        job.setFreelancer(freelancer);
        return job;
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void updateJobStep_freelancerCannotSetFinalStep() {
        JobController controller = createController();
        Job job = createAssignedJob();
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        authAs("freelancer@example.com");
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> controller.updateJobStep(10L, 4));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(jobRepository, never()).save(any());
    }

    @Test
    void updateJobStep_freelancerCanSetIntermediateStep() {
        JobController controller = createController();
        Job job = createAssignedJob();
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(jobRepository.save(any(Job.class))).thenAnswer(inv -> inv.getArgument(0));

        authAs("freelancer@example.com");
        Job updated = controller.updateJobStep(10L, 2);
        assertEquals(2, updated.getCurrentStep());
        assertEquals("IN_PROGRESS", updated.getStatus());
    }

    @Test
    void updateJobStep_clientCanSetFinalStepAndCompleteJob() {
        JobController controller = createController();
        Job job = createAssignedJob();
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(sharedFileRepository.findByJobId(10L)).thenReturn(List.of());
        when(jobRepository.save(any(Job.class))).thenAnswer(inv -> inv.getArgument(0));

        authAs("client@example.com");
        Job updated = controller.updateJobStep(10L, 4);
        assertEquals(4, updated.getCurrentStep());
        assertEquals("COMPLETED", updated.getStatus());
    }

    @Test
    void getJobById_incrementsViewCountForNonOwnerOnly() {
        JobController controller = createController();
        Job job = createAssignedJob();
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        authAs("viewer@example.com");
        controller.getJobById(10L);
        verify(jobRepository, times(1)).incrementViewCount(10L);

        clearInvocations(jobRepository);
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        authAs("client@example.com");
        controller.getJobById(10L);
        verify(jobRepository, never()).incrementViewCount(10L);
    }

    @Test
    void getJobById_fallsBackToClientProfileImageWhenUserAvatarMissing() {
        JobController controller = createController();
        Job job = createAssignedJob();
        Client clientProfile = new Client();
        clientProfile.setProfileImage("https://cdn.example.com/client-avatar.png");

        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(clientRepository.findByUser_Id(1L)).thenReturn(Optional.of(clientProfile));

        authAs("viewer@example.com");
        var dto = controller.getJobById(10L);
        assertEquals("https://cdn.example.com/client-avatar.png", dto.getClient().getProfilePictureUrl());
    }
}
