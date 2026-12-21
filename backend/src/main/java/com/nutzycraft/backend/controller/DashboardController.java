package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Proposal;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.JobRepository;

import com.nutzycraft.backend.service.ChatService;
import com.nutzycraft.backend.dto.ConversationDTO;
import com.nutzycraft.backend.dto.JobDTO;
import com.nutzycraft.backend.dto.UserSummaryDTO;
import com.nutzycraft.backend.repository.ProposalRepository;
import com.nutzycraft.backend.repository.TransactionRepository;
import com.nutzycraft.backend.repository.UserRepository;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private ProposalRepository proposalRepository;

    @Autowired
    private ChatService chatService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private FreelancerRepository freelancerRepository;

    @GetMapping("/client")
    public ClientDashboardDTO getClientDashboard() {
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));

        // Fetch jobs for client with eager loading to prevent N+1 queries
        List<Job> jobs = jobRepository.findByClientEmailWithUsers(email);

        long activeJobsCount = jobs.stream()
                .filter(j -> "OPEN".equalsIgnoreCase(j.getStatus()) || "IN_PROGRESS".equalsIgnoreCase(j.getStatus()))
                .count();
        long totalHires = jobs.stream().filter(j -> j.getFreelancer() != null).count();
        long jobViews = jobs.stream()
                .mapToLong(j -> j.getViewCount() != null ? j.getViewCount() : 0L)
                .sum();
        Double spent = transactionRepository.calculateTotalSpentByUser(email);
        double totalSpent = spent != null ? spent : 0.0;

        // Get Active Projects (IN_PROGRESS)
        List<JobDTO> activeProjects = jobs.stream()
                .filter(j -> "IN_PROGRESS".equalsIgnoreCase(j.getStatus()) || "OPEN".equalsIgnoreCase(j.getStatus()))
                .limit(5)
                .map(this::mapToJobDTO)
                .toList();

        // Get Recent Messages
        List<ConversationDTO> messages = chatService.getConversations(email).stream().limit(5).toList();

        ClientDashboardDTO stats = new ClientDashboardDTO();
        stats.setActiveJobs(activeJobsCount);
        stats.setTotalHires(totalHires);
        stats.setTotalSpent(totalSpent);
        stats.setJobViews(jobViews);
        stats.setActiveProjects(activeProjects);
        stats.setRecentMessages(messages);

        return stats;
    }

    @GetMapping("/freelancer")
    public FreelancerStatsDTO getFreelancerStats() {
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));

        // Fetch proposals to calc stats
        List<Proposal> proposals = proposalRepository.findByFreelancerEmail(email);
        long activeProposals = proposals.stream().filter(p -> "ACCEPTED".equalsIgnoreCase(p.getStatus())).count();

        // Fetch actual Active/Completed Jobs with eager loading to prevent N+1 queries
        List<Job> myJobs = jobRepository.findByFreelancerEmailWithUsers(email);
        long activeJobsVal = myJobs.stream().filter(j -> "IN_PROGRESS".equalsIgnoreCase(j.getStatus())).count();
        long completedJobsVal = myJobs.stream().filter(j -> "COMPLETED".equalsIgnoreCase(j.getStatus())).count();

        Double earned = transactionRepository.calculateSettledEarningsByUser(email);
        double totalEarnings = earned != null ? earned : 0.0;
        Double avgRating = jobRepository.getAverageRatingForFreelancer(email);

        // Get Active Orders (List)
        List<JobDTO> activeOrders = myJobs.stream()
                .filter(j -> "IN_PROGRESS".equalsIgnoreCase(j.getStatus()))
                .map(this::mapToJobDTO)
                .toList();

        // Get Recent Messages
        List<ConversationDTO> messages = chatService.getConversations(email).stream().limit(5).toList();

        // Get Recommended Jobs (Open jobs) - optimized query with eager fetching
        List<JobDTO> recommended = jobRepository.findTop5ByStatusIgnoreCaseWithUsers("OPEN").stream()
                .limit(5)
                .map(this::mapToJobDTO)
                .toList();

        Freelancer freelancerProfile = freelancerRepository.findByUser_Email(email).orElse(null);

        FreelancerStatsDTO stats = new FreelancerStatsDTO();
        stats.setActiveJobs(activeJobsVal > 0 ? activeJobsVal : activeProposals);
        stats.setCompletedJobs(completedJobsVal);
        stats.setTotalEarnings(totalEarnings);
        stats.setRating(avgRating != null ? avgRating : 0.0);
        stats.setActiveOrders(activeOrders);
        stats.setRecentMessages(messages);
        stats.setRecommendedJobs(recommended);
        stats.setKycStatus(freelancerProfile != null
                ? freelancerProfile.getEffectiveKycStatus()
                : Freelancer.KYC_NOT_SUBMITTED);
        stats.setKycVerified(freelancerProfile != null && freelancerProfile.isKycApproved());
        stats.setKycRejectionReason(freelancerProfile != null ? freelancerProfile.getKycRejectionReason() : null);
        stats.setKycSubmittedAt(freelancerProfile != null && freelancerProfile.getKycSubmittedAt() != null
                ? freelancerProfile.getKycSubmittedAt().toString()
                : null);
        stats.setKycReviewedAt(freelancerProfile != null && freelancerProfile.getKycReviewedAt() != null
                ? freelancerProfile.getKycReviewedAt().toString()
                : null);
        stats.setKycBannerDismissed(freelancerProfile != null && freelancerProfile.isKycBannerDismissed());

        return stats;
    }

    @Data
    public static class ClientDashboardDTO {
        private long activeJobs;
        private long totalHires;
        private double totalSpent;
        private long jobViews;
        private List<JobDTO> activeProjects;
        private List<ConversationDTO> recentMessages;
    }

    @Data
    public static class FreelancerStatsDTO {
        private double totalEarnings;
        private long completedJobs;
        private long activeJobs;
        private double rating;
        private List<JobDTO> activeOrders;
        private List<ConversationDTO> recentMessages;
        private List<JobDTO> recommendedJobs;
        private String kycStatus;
        private boolean kycVerified;
        private String kycRejectionReason;
        private String kycSubmittedAt;
        private String kycReviewedAt;
        private boolean kycBannerDismissed;
    }

    private JobDTO mapToJobDTO(Job job) {
        JobDTO dto = new JobDTO();
        dto.setId(job.getId());
        dto.setTitle(job.getTitle());
        dto.setDescription(job.getDescription());
        dto.setCategory(job.getCategory());
        dto.setBudget(job.getBudget());
        dto.setDuration(job.getDuration());
        dto.setPostedAt(job.getPostedAt());
        dto.setStatus(job.getStatus());
        dto.setCurrentStep(job.getCurrentStep());
        dto.setAttachments(job.getAttachments());
        dto.setRatingForClient(job.getRatingForClient());
        dto.setRatingForFreelancer(job.getRatingForFreelancer());
        dto.setReviewForClient(job.getReviewForClient());
        dto.setReviewForFreelancer(job.getReviewForFreelancer());

        if (job.getClient() != null) {
            UserSummaryDTO clientDTO = new UserSummaryDTO();
            clientDTO.setId(job.getClient().getId());
            clientDTO.setFullName(job.getClient().getFullName());
            clientDTO.setEmail(job.getClient().getEmail());
            // Intentionally not mapping profilePictureUrl to lighten the payload
            dto.setClient(clientDTO);
        }

        if (job.getFreelancer() != null) {
            UserSummaryDTO freelancerDTO = new UserSummaryDTO();
            freelancerDTO.setId(job.getFreelancer().getId());
            freelancerDTO.setFullName(job.getFreelancer().getFullName());
            freelancerDTO.setEmail(job.getFreelancer().getEmail());
            // Intentionally not mapping profilePictureUrl to lighten the payload
            dto.setFreelancer(freelancerDTO);
        }

        return dto;
    }
}
