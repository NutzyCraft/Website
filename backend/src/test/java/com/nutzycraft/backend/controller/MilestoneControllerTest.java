package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Milestone;
import com.nutzycraft.backend.entity.Transaction;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.MilestoneRepository;
import com.nutzycraft.backend.repository.TransactionRepository;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MilestoneControllerTest {

    @Mock private MilestoneRepository milestoneRepository;
    @Mock private TransactionRepository transactionRepository;

    private void authAs(String email) {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .claim("email", email)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
    }

    private MilestoneController createController() {
        MilestoneController controller = new MilestoneController();
        ReflectionTestUtils.setField(controller, "milestoneRepository", milestoneRepository);
        ReflectionTestUtils.setField(controller, "transactionRepository", transactionRepository);
        return controller;
    }

    private Milestone createMilestone(String status, String createdByEmail) {
        User client = new User();
        client.setEmail("client@example.com");
        User freelancer = new User();
        freelancer.setEmail("freelancer@example.com");

        Job job = new Job();
        job.setId(1L);
        job.setClient(client);
        job.setFreelancer(freelancer);

        Milestone m = new Milestone();
        m.setId(10L);
        m.setJob(job);
        m.setStatus(status);
        m.setCreatedByEmail(createdByEmail);
        return m;
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void updateStatus_freelancerCannotCompleteOrReopenCompleted() {
        MilestoneController controller = createController();
        authAs("freelancer@example.com");

        Milestone pending = createMilestone("PENDING", "client@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(pending));
        ResponseStatusException ex1 = assertThrows(ResponseStatusException.class,
                () -> controller.updateStatus(10L, "COMPLETED"));
        assertEquals(HttpStatus.FORBIDDEN, ex1.getStatusCode());

        Milestone completed = createMilestone("COMPLETED", "client@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(completed));
        ResponseStatusException ex2 = assertThrows(ResponseStatusException.class,
                () -> controller.updateStatus(10L, "IN_PROGRESS"));
        assertEquals(HttpStatus.FORBIDDEN, ex2.getStatusCode());
    }

    @Test
    void updateStatus_freelancerCanMovePendingToInProgress() {
        MilestoneController controller = createController();
        authAs("freelancer@example.com");

        Milestone pending = createMilestone("PENDING", "freelancer@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(pending));
        when(milestoneRepository.save(any(Milestone.class))).thenAnswer(inv -> inv.getArgument(0));

        Milestone updated = controller.updateStatus(10L, "IN_PROGRESS");
        assertEquals("IN_PROGRESS", updated.getStatus());
    }

    @Test
    void updateStatus_clientCanCompleteMilestone() {
        MilestoneController controller = createController();
        authAs("client@example.com");

        Milestone inProgress = createMilestone("IN_PROGRESS", "freelancer@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(inProgress));
        when(milestoneRepository.save(any(Milestone.class))).thenAnswer(inv -> inv.getArgument(0));

        Milestone updated = controller.updateStatus(10L, "COMPLETED");
        assertEquals("COMPLETED", updated.getStatus());
    }

    @Test
    void deleteMilestone_enforcesRoleAndPaidRules() {
        MilestoneController controller = createController();

        // Freelancer cannot delete client-created milestone
        authAs("freelancer@example.com");
        Milestone clientCreated = createMilestone("PENDING", "client@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(clientCreated));
        ResponseStatusException ex1 = assertThrows(ResponseStatusException.class,
                () -> controller.deleteMilestone(10L));
        assertEquals(HttpStatus.FORBIDDEN, ex1.getStatusCode());

        // Freelancer can delete own PENDING milestone
        Milestone ownPending = createMilestone("PENDING", "freelancer@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(ownPending));
        assertEquals(HttpStatus.OK, controller.deleteMilestone(10L).getStatusCode());
        verify(milestoneRepository).deleteById(10L);

        // Nobody can delete PAID milestone
        authAs("client@example.com");
        Milestone paid = createMilestone("PAID", "client@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(paid));
        ResponseStatusException ex2 = assertThrows(ResponseStatusException.class,
                () -> controller.deleteMilestone(10L));
        assertEquals(HttpStatus.BAD_REQUEST, ex2.getStatusCode());
    }

    @Test
    void updateAndDelete_blockedWhenBankTransferProofSubmittedOrReceived() {
        MilestoneController controller = createController();
        authAs("client@example.com");

        Milestone pending = createMilestone("IN_PROGRESS", "client@example.com");
        when(milestoneRepository.findById(10L)).thenReturn(Optional.of(pending));
        when(transactionRepository.existsByMilestoneIdAndTypeAndStatusAndProofKeyIsNotNull(
                10L, Transaction.TransactionType.INBOUND_BANK_TRANSFER, Transaction.TransactionStatus.PENDING))
                .thenReturn(true);

        assertEquals(HttpStatus.BAD_REQUEST,
                assertThrows(ResponseStatusException.class, () -> controller.updateStatus(10L, "COMPLETED")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST,
                assertThrows(ResponseStatusException.class, () -> controller.deleteMilestone(10L)).getStatusCode());
    }
}
