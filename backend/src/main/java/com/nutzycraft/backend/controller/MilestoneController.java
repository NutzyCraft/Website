package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Milestone;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.MilestoneRepository;
import com.nutzycraft.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/milestones")
public class MilestoneController {

    @Autowired
    private MilestoneRepository milestoneRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.nutzycraft.backend.repository.TransactionRepository transactionRepository;

    @Autowired(required = false)
    private com.nutzycraft.backend.service.NotificationService notificationService;

    @GetMapping("/job/{jobId}")
    public List<Milestone> getMilestonesByJob(@PathVariable @NonNull Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Job not found"));
        requireJobParticipant(job);
        return milestoneRepository.findByJobId(jobId);
    }

    private boolean isJobClient(Job job) {
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        return job.getClient() != null && job.getClient().getEmail() != null
                && job.getClient().getEmail().equalsIgnoreCase(email);
    }

    private boolean isJobFreelancer(Job job) {
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        return job.getFreelancer() != null && job.getFreelancer().getEmail() != null
                && job.getFreelancer().getEmail().equalsIgnoreCase(email);
    }

    private void requireJobParticipant(Job job) {
        if (com.nutzycraft.backend.security.CurrentUser.isAdmin()) {
            return;
        }
        if (!isJobClient(job) && !isJobFreelancer(job)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "You are not a participant on this job");
        }
    }

    @PostMapping
    public Milestone createMilestone(@RequestBody MilestoneRequest request) {
        Long jobId = request.getJobId();
        if (jobId == null) {
            throw new IllegalArgumentException("Job ID is required");
        }
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new RuntimeException("Job not found"));
        requireJobParticipant(job);

        String creatorEmail = com.nutzycraft.backend.security.CurrentUser.email();
        User creator = userRepository.findByEmail(creatorEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Milestone milestone = new Milestone();
        milestone.setJob(job);
        milestone.setTitle(request.getTitle());
        milestone.setDescription(request.getDescription());
        milestone.setAmount(request.getAmount());
        milestone.setStatus("PENDING");
        milestone.setDueDate(request.getDueDate());
        milestone.setCreatedBy(creator.getFullName());
        milestone.setCreatedByEmail(creatorEmail);

        return milestoneRepository.save(milestone);
    }

    @PutMapping("/{id}/status")
    @Transactional
    public Milestone updateStatus(@PathVariable @NonNull Long id, @RequestParam String status) {
        Milestone milestone = milestoneRepository.findById(id)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Milestone not found"));
        requireJobParticipant(milestone.getJob());
        String normalized = status != null ? status.trim().toUpperCase() : "";
        if (!java.util.Set.of("PENDING", "IN_PROGRESS", "COMPLETED").contains(normalized)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Invalid milestone status. Allowed: PENDING, IN_PROGRESS, COMPLETED");
        }
        if ("PAID".equalsIgnoreCase(milestone.getStatus()) || hasActiveBankTransfer(milestone.getId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Milestones with a submitted or approved bank transfer cannot be modified");
        }
        boolean currentlyCompleted = "COMPLETED".equalsIgnoreCase(milestone.getStatus());
        boolean markingCompleted = "COMPLETED".equals(normalized);
        if ((markingCompleted || currentlyCompleted)
                && !com.nutzycraft.backend.security.CurrentUser.isAdmin()
                && !isJobClient(milestone.getJob())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Only the client can mark a milestone as completed or reopen a completed milestone");
        }
        milestone.setStatus(normalized);
        Milestone saved = milestoneRepository.save(milestone);

        if (!currentlyCompleted && markingCompleted && notificationService != null
                && saved.getJob() != null && saved.getJob().getFreelancer() != null) {
            Job job = saved.getJob();
            String clientName = job.getClient() != null ? job.getClient().getDisplayName() : "The client";
            String jobTitle = job.getTitle() != null ? job.getTitle() : "your project";
            String milestoneTitle = saved.getTitle() != null ? saved.getTitle() : "Project Milestone";
            notificationService.notifyUser(
                    job.getFreelancer(),
                    "Milestone Completed",
                    clientName + " marked milestone \"" + milestoneTitle + "\" as completed on \"" + jobTitle + "\".",
                    "SUCCESS",
                    "/freelancer/track-job?jobId=" + job.getId(),
                    "milestone-completed",
                    java.util.Map.of(
                            "freelancer_name", job.getFreelancer().getDisplayName(),
                            "client_name", clientName,
                            "job_title", jobTitle,
                            "milestone_title", milestoneTitle
                    )
            );
        }

        return saved;
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteMilestone(@PathVariable @NonNull Long id) {
        Milestone milestone = milestoneRepository.findById(id).orElse(null);
        if (milestone == null) {
            return ResponseEntity.notFound().build();
        }
        requireJobParticipant(milestone.getJob());
        if ("PAID".equalsIgnoreCase(milestone.getStatus()) || hasActiveBankTransfer(milestone.getId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Milestones with a submitted or approved bank transfer cannot be deleted");
        }
        if (!com.nutzycraft.backend.security.CurrentUser.isAdmin() && !isJobClient(milestone.getJob())) {
            String callerEmail = com.nutzycraft.backend.security.CurrentUser.email();
            boolean isCreatorOfPending = milestone.getCreatedByEmail() != null
                    && milestone.getCreatedByEmail().equalsIgnoreCase(callerEmail)
                    && "PENDING".equalsIgnoreCase(milestone.getStatus());
            if (!isCreatorOfPending) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN,
                        "Only the client (or creator of a pending milestone) can delete this milestone");
            }
        }
        milestoneRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    private boolean hasActiveBankTransfer(Long milestoneId) {
        if (milestoneId == null || transactionRepository == null) {
            return false;
        }
        return transactionRepository.existsByMilestoneIdAndTypeAndStatusAndProofKeyIsNotNull(
                        milestoneId,
                        com.nutzycraft.backend.entity.Transaction.TransactionType.INBOUND_BANK_TRANSFER,
                        com.nutzycraft.backend.entity.Transaction.TransactionStatus.PENDING)
                || transactionRepository.existsByMilestoneIdAndTypeAndStatusIn(
                        milestoneId,
                        com.nutzycraft.backend.entity.Transaction.TransactionType.INBOUND_BANK_TRANSFER,
                        java.util.List.of(com.nutzycraft.backend.entity.Transaction.TransactionStatus.RECEIVED));
    }

    // DTO
    @lombok.Data
    public static class MilestoneRequest {
        private Long jobId;
        private String title;
        private String description;
        private Double amount;
        private java.time.LocalDate dueDate;
    }
}
