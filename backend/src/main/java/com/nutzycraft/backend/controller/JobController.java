package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.repository.JobRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private com.nutzycraft.backend.repository.UserRepository userRepository;

    @Autowired
    private com.nutzycraft.backend.repository.ClientRepository clientRepository;

    @Autowired
    private com.nutzycraft.backend.repository.SharedFileRepository sharedFileRepository;

    @Autowired
    private com.nutzycraft.backend.service.FileUploadService fileUploadService;

    @Autowired(required = false)
    private com.nutzycraft.backend.service.NotificationService notificationService;

    @GetMapping
    public List<com.nutzycraft.backend.dto.JobDTO> getAllJobs(@RequestParam(required = false) String search) {
        List<Job> jobs;
        if (search != null && !search.isEmpty()) {
            jobs = jobRepository.searchActiveJobs(search, "COMPLETED");
        } else {
            jobs = jobRepository.findByStatusNot("COMPLETED");
        }
        return jobs.stream().map(this::toPublicJobDTO).toList();
    }

    @GetMapping("/{id}")
    public com.nutzycraft.backend.dto.JobDTO getJobById(@PathVariable @NonNull Long id) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Job not found"));
        String callerEmail = com.nutzycraft.backend.security.CurrentUser.optionalEmail();
        boolean isOwner = callerEmail != null
                && job.getClient() != null
                && job.getClient().getEmail() != null
                && job.getClient().getEmail().equalsIgnoreCase(callerEmail);
        if (!isOwner) {
            jobRepository.incrementViewCount(id);
        }
        com.nutzycraft.backend.dto.JobDTO dto = toPublicJobDTO(job);
        if (dto.getClient() != null
                && (dto.getClient().getProfilePictureUrl() == null || dto.getClient().getProfilePictureUrl().isBlank())
                && job.getClient() != null) {
            clientRepository.findByUser_Id(job.getClient().getId())
                    .map(com.nutzycraft.backend.entity.Client::getProfileImage)
                    .filter(url -> url != null && !url.isBlank())
                    .ifPresent(dto.getClient()::setProfilePictureUrl);
        }
        return dto;
    }

    private com.nutzycraft.backend.dto.JobDTO toPublicJobDTO(Job job) {
        com.nutzycraft.backend.dto.JobDTO dto = new com.nutzycraft.backend.dto.JobDTO();
        dto.setId(job.getId());
        dto.setTitle(job.getTitle());
        dto.setDescription(job.getDescription());
        dto.setCategory(job.getCategory());
        dto.setBudget(job.getBudget());
        dto.setDuration(job.getDuration());
        dto.setStatus(job.getStatus());
        dto.setPostedAt(job.getPostedAt());
        dto.setCurrentStep(job.getCurrentStep());
        dto.setTimelineLabels(job.getTimelineLabels());
        dto.setAttachments(job.getAttachments());
        dto.setRatingForClient(job.getRatingForClient());
        dto.setRatingForFreelancer(job.getRatingForFreelancer());
        dto.setReviewForClient(job.getReviewForClient());
        dto.setReviewForFreelancer(job.getReviewForFreelancer());
        if (job.getClient() != null) {
            com.nutzycraft.backend.dto.UserSummaryDTO c = new com.nutzycraft.backend.dto.UserSummaryDTO();
            c.setId(job.getClient().getId());
            c.setFullName(job.getClient().getDisplayName());
            c.setProfilePictureUrl(job.getClient().getProfilePictureUrl());
            c.setDeletedAt(job.getClient().getDeletedAt());
            dto.setClient(c);
        }
        if (job.getFreelancer() != null) {
            com.nutzycraft.backend.dto.UserSummaryDTO f = new com.nutzycraft.backend.dto.UserSummaryDTO();
            f.setId(job.getFreelancer().getId());
            f.setFullName(job.getFreelancer().getDisplayName());
            f.setProfilePictureUrl(job.getFreelancer().getProfilePictureUrl());
            f.setDeletedAt(job.getFreelancer().getDeletedAt());
            dto.setFreelancer(f);
        }
        return dto;
    }

    @Autowired
    private com.nutzycraft.backend.repository.ProposalRepository proposalRepository;

    @GetMapping("/my-jobs")
    public List<JobWithProposalsDTO> getMyJobs() {
        List<Job> jobs = jobRepository.findByClient_Email(com.nutzycraft.backend.security.CurrentUser.email());
        return jobs.stream().map(job -> {
            long proposalCount = proposalRepository.countByJobId(job.getId());
            return new JobWithProposalsDTO(job, proposalCount);
        }).toList();
    }

    @lombok.Data
    public static class JobWithProposalsDTO {
        private Long id;
        private String title;
        private String description;
        private String category;
        private Double budget;
        private String duration;
        private String status;
        private java.time.LocalDateTime postedAt;
        private long proposalCount;
        private String attachments;

        public JobWithProposalsDTO(Job job, long proposalCount) {
            this.id = job.getId();
            this.title = job.getTitle();
            this.description = job.getDescription();
            this.category = job.getCategory();
            this.budget = job.getBudget();
            this.duration = job.getDuration();
            this.status = job.getStatus();
            this.postedAt = job.getPostedAt();
            this.proposalCount = proposalCount;
            this.attachments = job.getAttachments();
        }
    }

    @PostMapping
    public Job createJob(@RequestBody CreateJobRequest request) {
        if (request == null || request.getTitle() == null || request.getTitle().isBlank()) {
            throw new IllegalArgumentException("Job title is required");
        }
        com.nutzycraft.backend.entity.User caller = userRepository
                .findByEmail(com.nutzycraft.backend.security.CurrentUser.email())
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (caller.getRole() != com.nutzycraft.backend.entity.User.Role.CLIENT) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Only clients can post jobs");
        }
        Job job = new Job();
        job.setTitle(request.getTitle().trim());
        job.setDescription(request.getDescription());
        job.setCategory(request.getCategory());
        job.setBudget(request.getBudget());
        job.setDuration(request.getDuration());
        job.setAttachments(request.getAttachments());
        job.setClient(caller);
        job.setFreelancer(null);
        job.setStatus("OPEN");
        job.setCurrentStep(1);
        job.setPostedAt(java.time.LocalDateTime.now());
        return jobRepository.save(job);
    }

    @lombok.Data
    public static class CreateJobRequest {
        private String title;
        private String description;
        private String category;
        private Double budget;
        private String duration;
        private String attachments;
    }

    @Autowired
    private com.nutzycraft.backend.service.PaymentService paymentService;

    private void requireJobParticipant(Job job) {
        if (com.nutzycraft.backend.security.CurrentUser.isAdmin()) {
            return;
        }
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        boolean isClient = job.getClient() != null && job.getClient().getEmail().equalsIgnoreCase(email);
        boolean isFreelancer = job.getFreelancer() != null && job.getFreelancer().getEmail().equalsIgnoreCase(email);
        if (!isClient && !isFreelancer) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "You are not a participant on this job");
        }
    }

    private void requireJobClient(Job job) {
        if (com.nutzycraft.backend.security.CurrentUser.isAdmin()) {
            return;
        }
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        boolean isClient = job.getClient() != null && job.getClient().getEmail().equalsIgnoreCase(email);
        if (!isClient) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Only the client can complete this job");
        }
    }

    @PostMapping("/{id}/complete")
    public void completeJob(@PathVariable @NonNull Long id) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Job not found"));
        requireJobClient(job);
        paymentService.completeJob(id);
    }

    @PutMapping("/{id}/step")
    @org.springframework.transaction.annotation.Transactional
    public Job updateJobStep(@PathVariable @NonNull Long id, @RequestParam Integer step) {
        Job job = jobRepository.findById(id).orElseThrow(() -> new RuntimeException("Job not found"));
        requireJobParticipant(job);

        int maxSteps = 4;
        if (job.getTimelineLabels() != null && !job.getTimelineLabels().trim().isEmpty()) {
            maxSteps = job.getTimelineLabels().split(",").length;
        }

        if (step < 1 || step > maxSteps) {
            throw new IllegalArgumentException("Invalid step");
        }
        if (step == maxSteps) {
            requireJobClient(job);
        }
        boolean wasCompleted = "COMPLETED".equalsIgnoreCase(job.getStatus());
        job.setCurrentStep(step);
        if (step == maxSteps) {
            job.setStatus("COMPLETED");
            
            // Automatically delete all shared files when job is completed
            try {
                List<com.nutzycraft.backend.entity.SharedFile> files = sharedFileRepository.findByJobId(id);
                for (com.nutzycraft.backend.entity.SharedFile file : files) {
                    try {
                        fileUploadService.deletePrivateFile(file.getPublicId());
                    } catch (Exception e) {
                        System.err.println("Failed to delete file from storage: " + file.getPublicId());
                    }
                }
                sharedFileRepository.deleteByJobId(id);
            } catch (Exception e) {
                System.err.println("Error deleting shared files for job " + id + ": " + e.getMessage());
            }
        }
        Job savedJob = jobRepository.save(job);

        if (!wasCompleted && step == maxSteps && notificationService != null && savedJob.getFreelancer() != null) {
            String clientName = savedJob.getClient() != null ? savedJob.getClient().getDisplayName() : "The client";
            String jobTitle = savedJob.getTitle() != null ? savedJob.getTitle() : "your project";
            notificationService.notifyUser(
                    savedJob.getFreelancer(),
                    "Project Completed!",
                    clientName + " marked \"" + jobTitle + "\" as completed.",
                    "SUCCESS",
                    "/freelancer/track-job?jobId=" + savedJob.getId(),
                    "job-completed-freelancer",
                    java.util.Map.of(
                            "freelancer_name", savedJob.getFreelancer().getDisplayName(),
                            "client_name", clientName,
                            "job_title", jobTitle
                    )
            );
        }
        return savedJob;
    }

    @PutMapping("/{id}/timeline")
    public Job updateTimeline(@PathVariable @NonNull Long id, @RequestBody java.util.Map<String, String> payload) {
        Job job = jobRepository.findById(id).orElseThrow(() -> new RuntimeException("Job not found"));
        requireJobParticipant(job);
        job.setTimelineLabels(payload.get("labels"));
        return jobRepository.save(job);
    }

    @Autowired
    private com.nutzycraft.backend.repository.FreelancerRepository freelancerRepository;

    @PostMapping("/{id}/review")
    public Job addReview(
            @PathVariable @NonNull Long id,
            @RequestParam Integer rating,
            @RequestParam String reviewText,
            @RequestParam String role // "CLIENT" or "FREELANCER" indicating WHO IS REVIEWING
    ) {
        String reviewerEmail = com.nutzycraft.backend.security.CurrentUser.email();
        Job job = jobRepository.findById(id).orElseThrow(() -> new RuntimeException("Job not found"));

        if (!"COMPLETED".equals(job.getStatus())) {
            throw new RuntimeException("Job must be COMPLETED to leave a review.");
        }
        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }
        if (role == null) {
            throw new IllegalArgumentException("Invalid Role");
        }

        if (role.equalsIgnoreCase("CLIENT")) {
            // Client is reviewing Freelancer
            if (job.getClient() == null || job.getClient().getEmail() == null
                    || !job.getClient().getEmail().equalsIgnoreCase(reviewerEmail)) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN,
                        "Unauthorized: Reviewer email does not match Job Client");
            }
            job.setRatingForFreelancer(rating);
            job.setReviewForFreelancer(reviewText);
            jobRepository.save(job);

            // Update Freelancer Aggregate Rating
            if (job.getFreelancer() != null) {
                Double avg = jobRepository.getAverageRatingForFreelancer(job.getFreelancer().getEmail());
                com.nutzycraft.backend.entity.Freelancer f = freelancerRepository
                        .findByUser_Id(job.getFreelancer().getId())
                        .orElse(null);
                if (f != null && avg != null) {
                    f.setRating(avg);
                    freelancerRepository.save(f);
                }

                if (notificationService != null) {
                    String reviewerName = job.getClient() != null ? job.getClient().getDisplayName() : "Your client";
                    String jobTitle = job.getTitle() != null ? job.getTitle() : "your project";
                    String safeReview = (reviewText != null && !reviewText.isBlank())
                            ? reviewText.trim() : "Great experience working together!";
                    notificationService.notifyUser(
                            job.getFreelancer(),
                            "New Review Received",
                            reviewerName + " left you a " + rating + "-star review for \"" + jobTitle + "\".",
                            "INFO",
                            "/freelancer/my-profile",
                            "review-received",
                            java.util.Map.of(
                                    "recipient_name", job.getFreelancer().getDisplayName(),
                                    "reviewer_name", reviewerName,
                                    "job_title", jobTitle,
                                    "rating", String.valueOf(rating),
                                    "review_text", safeReview
                            )
                    );
                }
            }

        } else if (role.equalsIgnoreCase("FREELANCER")) {
            // Freelancer is reviewing Client
            if (job.getFreelancer() == null || job.getFreelancer().getEmail() == null
                    || !job.getFreelancer().getEmail().equalsIgnoreCase(reviewerEmail)) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN,
                        "Unauthorized: Reviewer email does not match Job Freelancer");
            }
            job.setRatingForClient(rating);
            job.setReviewForClient(reviewText);
            jobRepository.save(job);

            if (notificationService != null && job.getClient() != null) {
                String reviewerName = job.getFreelancer().getDisplayName();
                String jobTitle = job.getTitle() != null ? job.getTitle() : "your project";
                String safeReview = (reviewText != null && !reviewText.isBlank())
                        ? reviewText.trim() : "Great experience working together!";
                notificationService.notifyUser(
                        job.getClient(),
                        "New Review Received",
                        reviewerName + " left you a " + rating + "-star review for \"" + jobTitle + "\".",
                        "INFO",
                        "/client/profile",
                        "review-received",
                        java.util.Map.of(
                                "recipient_name", job.getClient().getDisplayName(),
                                "reviewer_name", reviewerName,
                                "job_title", jobTitle,
                                "rating", String.valueOf(rating),
                                "review_text", safeReview
                        )
                );
            }

            // Note: Client entity doesn't have a persisted rating field yet, calculating on
            // fly in DTO.
        } else {
            throw new IllegalArgumentException("Invalid Role");
        }

        return job;
    }
}
