package com.nutzycraft.backend.service;

import com.nutzycraft.backend.entity.*;
import com.nutzycraft.backend.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserDeletionService {

    private final UserRepository userRepository;
    private final FreelancerRepository freelancerRepository;
    private final FreelancerPortfolioItemRepository freelancerPortfolioItemRepository;
    private final ClientRepository clientRepository;
    private final JobRepository jobRepository;
    private final ProposalRepository proposalRepository;
    private final NotificationRepository notificationRepository;
    private final ChatRepository chatRepository;
    private final SharedFileRepository sharedFileRepository;
    private final DisputeRepository disputeRepository;
    private final SupportMessageRepository supportMessageRepository;
    private final TransactionRepository transactionRepository;
    private final FileUploadService fileUploadService;

    /**
     * Soft deletes a user account by marking it as deleted instead of permanently removing it.
     * Associated data like chat messages are also marked as deleted.
     * Admin can permanently delete the account later.
     */
    @Transactional
    public void deleteUserAccount(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Long userId = user.getId();

        log.info("Starting soft delete for user: {} (ID: {})", email, userId);

        // 1. Mark MongoDB chat messages as deleted
        softDeleteChatMessages(userId);

        // 2. Mark the user as deleted
        user.setDeleted(true);
        user.setDeletedAt(LocalDateTime.now());
        userRepository.save(user);
        
        log.info("Soft deleted user account: {}", email);
    }

    /**
     * Permanently deletes a user and all their associated data from PostgreSQL, MongoDB, and Object Storage.
     * This is a destructive operation and cannot be undone.
     * Should only be called by admins for accounts that have been soft-deleted for 30+ days.
     */
    @Transactional
    public void permanentlyDeleteUserAccount(String email) {
        User user = userRepository.findByEmailIncludingDeleted(email)
                .filter(User::isDeleted)
                .orElseThrow(() -> new RuntimeException("Deleted user not found"));

        purgeUserData(user);
    }

    /**
     * Immediately and permanently deletes a user and all associated data,
     * regardless of whether they've gone through the soft-delete grace period.
     * Used for deletions initiated directly in Clerk (see ClerkWebhookController),
     * which are treated as deliberate admin/dev actions rather than user-initiated
     * account closures.
     */
    @Transactional
    public void forcePermanentlyDeleteUserAccount(String email) {
        User user = userRepository.findByEmailIncludingDeleted(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        purgeUserData(user);
    }

    /**
     * Permanently deletes a user and all their associated data from PostgreSQL, MongoDB, and Object Storage.
     * This is a destructive operation and cannot be undone.
     */
    private void purgeUserData(User user) {
        String email = user.getEmail();
        Long userId = user.getId();
        List<String> publicAssetUrls = new ArrayList<>();

        log.info("Starting permanent deletion for user: {} (ID: {})", email, userId);

        // 1. Permanently delete MongoDB chat messages
        permanentlyDeleteChatMessages(userId);

        // 2. Collect Object Storage URLs and delete PostgreSQL data based on role
        if (user.getRole() == User.Role.FREELANCER) {
            publicAssetUrls.addAll(deleteFreelancerData(email, userId));
        } else if (user.getRole() == User.Role.CLIENT) {
            publicAssetUrls.addAll(deleteClientData(email, userId));
        }

        // 3. Clean up disputes, support messages, notifications, and detach ledger transactions
        disputeRepository.deleteByClient_IdOrFreelancer_Id(userId, userId);
        supportMessageRepository.deleteBySender_Id(userId);
        List<Transaction> userTransactions = transactionRepository.findByRelatedUser_Id(userId);
        if (!userTransactions.isEmpty()) {
            userTransactions.forEach(t -> t.setRelatedUser(null));
            transactionRepository.saveAll(userTransactions);
        }
        deleteNotifications(userId);

        // 4. Delete the user record permanently
        userRepository.delete(user);
        log.info("Permanently deleted user record for: {}", email);

        // 5. Delete public Object Storage assets (after DB deletions)
        deletePublicStorageAssets(publicAssetUrls);

        log.info("Permanent account deletion completed for user: {}", email);
    }

    private void softDeleteChatMessages(Long userId) {
        try {
            // Mark all messages where user is sender or receiver as deleted
            List<ChatMessage> messages = chatRepository.findBySenderIdOrReceiverIdOrderByTimestampDesc(userId, userId);
            if (!messages.isEmpty()) {
                java.time.Instant now = java.time.Instant.now();
                for (ChatMessage message : messages) {
                    message.setDeletedAt(now);
                }
                chatRepository.saveAll(messages);
                log.info("Soft deleted {} chat messages from MongoDB for user ID: {}", messages.size(), userId);
            }
        } catch (Exception e) {
            log.error("Error soft deleting MongoDB data for user {}: {}", userId, e.getMessage());
            // Continue with deletion even if MongoDB fails
        }
    }

    private void permanentlyDeleteChatMessages(Long userId) {
        try {
            // Permanently delete all messages where user is sender or receiver
            List<ChatMessage> messages = chatRepository.findBySenderIdOrReceiverIdOrderByTimestampDesc(userId, userId);
            if (!messages.isEmpty()) {
                chatRepository.deleteAll(messages);
                log.info("Permanently deleted {} chat messages from MongoDB for user ID: {}", messages.size(), userId);
            }
        } catch (Exception e) {
            log.error("Error permanently deleting MongoDB data for user {}: {}", userId, e.getMessage());
            // Continue with deletion even if MongoDB fails
        }
    }

    private List<String> deleteFreelancerData(String email, Long userId) {
        List<String> publicAssetUrls = new ArrayList<>();

        // Get freelancer profile
        freelancerRepository.findByUser_Email(email).ifPresent(freelancer -> {
            // Collect managed Object Storage URLs from freelancer
            if (fileUploadService.isManagedPublicUrl(freelancer.getProfileImage())) {
                publicAssetUrls.add(freelancer.getProfileImage());
            }
            if (fileUploadService.isManagedPublicUrl(freelancer.getBannerImage())) {
                publicAssetUrls.add(freelancer.getBannerImage());
            }
            if (freelancer.getKycDocumentKey() != null && !freelancer.getKycDocumentKey().isBlank()) {
                try {
                    fileUploadService.deletePrivateFile(freelancer.getKycDocumentKey());
                } catch (Exception e) {
                    log.warn("Failed to delete KYC document for freelancer {}: {}", email, e.getMessage());
                }
            }

            // Collect managed Object Storage URLs and delete portfolio items
            List<FreelancerPortfolioItem> portfolioItems =
                    freelancerPortfolioItemRepository.findByFreelancer_IdOrderByCreatedAtDescIdDesc(freelancer.getId());
            if (!portfolioItems.isEmpty()) {
                for (FreelancerPortfolioItem item : portfolioItems) {
                    if (fileUploadService.isManagedPublicUrl(item.getImageUrl())) {
                        publicAssetUrls.add(item.getImageUrl());
                    }
                }
                freelancerPortfolioItemRepository.deleteByFreelancer_Id(freelancer.getId());
                log.info("Deleted {} portfolio items for freelancer: {}", portfolioItems.size(), email);
            }

            // Delete proposals by this freelancer
            List<Proposal> proposals = proposalRepository.findByFreelancerEmail(email);
            if (!proposals.isEmpty()) {
                proposalRepository.deleteAll(proposals);
                log.info("Deleted {} proposals for freelancer: {}", proposals.size(), email);
            }

            // Handle jobs where this freelancer is assigned
            // We'll just unassign the freelancer rather than deleting client's jobs
            List<Job> assignedJobs = jobRepository.findByFreelancer_Email(email);
            for (Job job : assignedJobs) {
                job.setFreelancer(null);
                job.setStatus("OPEN"); // Reopen the job so client can find another freelancer
                jobRepository.save(job);
            }
            log.info("Unassigned freelancer from {} jobs", assignedJobs.size());

            // Delete the freelancer profile
            freelancerRepository.delete(freelancer);
            log.info("Deleted freelancer profile for: {}", email);
        });

        return publicAssetUrls;
    }

    private List<String> deleteClientData(String email, Long userId) {
        List<String> publicAssetUrls = new ArrayList<>();

        // Get client profile
        clientRepository.findByUser_Email(email).ifPresent(client -> {
            // Collect managed Object Storage URLs from client
            if (fileUploadService.isManagedPublicUrl(client.getProfileImage())) {
                publicAssetUrls.add(client.getProfileImage());
            }

            // Delete jobs created by this client
            List<Job> jobs = jobRepository.findByClient_Email(email);
            for (Job job : jobs) {
                // Collect any managed Object Storage attachments from jobs (comma-separated URLs)
                if (job.getAttachments() != null && !job.getAttachments().isEmpty()) {
                    String[] attachmentUrls = job.getAttachments().split(",");
                    for (String attachment : attachmentUrls) {
                        String trimmed = attachment.trim();
                        if (fileUploadService.isManagedPublicUrl(trimmed)) {
                            publicAssetUrls.add(trimmed);
                        }
                    }
                }
                
                // Delete shared files for this job first to avoid FK violations
                List<SharedFile> sharedFiles = sharedFileRepository.findByJobId(job.getId());
                for (SharedFile sf : sharedFiles) {
                    if (sf.getPublicId() != null) {
                        try {
                            fileUploadService.deletePrivateFile(sf.getPublicId());
                        } catch (Exception ignored) {
                        }
                    }
                }
                if (!sharedFiles.isEmpty()) {
                    sharedFileRepository.deleteByJobId(job.getId());
                }

                // Delete proposals for this job first
                List<Proposal> proposals = proposalRepository.findByJobId(job.getId());
                if (!proposals.isEmpty()) {
                    proposalRepository.deleteAll(proposals);
                }
            }
            
            // Delete all jobs
            if (!jobs.isEmpty()) {
                jobRepository.deleteAll(jobs);
                log.info("Deleted {} jobs for client: {}", jobs.size(), email);
            }

            // Delete the client profile
            clientRepository.delete(client);
            log.info("Deleted client profile for: {}", email);
        });

        return publicAssetUrls;
    }

    private void deleteNotifications(Long userId) {
        try {
            List<Notification> notifications = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId);
            if (!notifications.isEmpty()) {
                notificationRepository.deleteAll(notifications);
                log.info("Deleted {} notifications for user ID: {}", notifications.size(), userId);
            }
        } catch (Exception e) {
            log.error("Error deleting notifications for user {}: {}", userId, e.getMessage());
        }
    }

    private void deletePublicStorageAssets(List<String> urls) {
        for (String url : urls) {
            try {
                fileUploadService.deletePublicFileByUrl(url);
                log.info("Deleted Object Storage asset: {}", url);
            } catch (Exception e) {
                log.error("Error deleting Object Storage asset {}: {}", url, e.getMessage());
                // Continue with other deletions
            }
        }
    }
}
