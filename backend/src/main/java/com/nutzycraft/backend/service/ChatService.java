package com.nutzycraft.backend.service;

import com.nutzycraft.backend.dto.ConversationDTO;
import com.nutzycraft.backend.entity.ChatMessage;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.ChatRepository;
import com.nutzycraft.backend.repository.UserRepository;
import com.nutzycraft.backend.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.aggregation.ConditionalOperators;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.lang.NonNull;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private final ChatRepository chatRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final EmailNotificationService emailNotificationService;
    private final MongoTemplate mongoTemplate;

    public ChatService(ChatRepository chatRepository,
                       UserRepository userRepository,
                       NotificationRepository notificationRepository,
                       @Lazy SimpMessagingTemplate messagingTemplate,
                       EmailNotificationService emailNotificationService,
                       MongoTemplate mongoTemplate) {
        this.chatRepository = chatRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
        this.emailNotificationService = emailNotificationService;
        this.mongoTemplate = mongoTemplate;
    }

    public com.nutzycraft.backend.dto.MessageResponse sendMessage(String senderEmail, Long receiverId, String content) {
        User sender = userRepository.findByEmail(senderEmail)
                .orElseThrow(() -> new RuntimeException("Sender not found"));

        if (receiverId == null) throw new IllegalArgumentException("Receiver ID cannot be null");
        
        User receiver = userRepository.findById(receiverId)
                .orElseThrow(() -> new RuntimeException("Receiver not found"));

        ChatMessage message = new ChatMessage();
        message.setSenderId(sender.getId());
        message.setReceiverId(receiverId);
        message.setContent(content);
        
        ChatMessage saved = chatRepository.save(message);

        com.nutzycraft.backend.dto.MessageResponse response = com.nutzycraft.backend.dto.MessageResponse.builder()
                .id(saved.getId())
                .content(saved.getContent())
                .timestamp(saved.getTimestamp())
                .receiverId(receiverId)
                .read(saved.getReadAt() != null)
                .sender(com.nutzycraft.backend.dto.MessageResponse.UserSummary.builder()
                        .id(sender.getId())
                        .email(sender.getEmail())
                        .fullName(sender.getFullName())
                        .build())
                .build();

        // Push to both parties via user destinations — routed by email (principal name)
        messagingTemplate.convertAndSendToUser(sender.getEmail(), "/queue/messages", response);
        messagingTemplate.convertAndSendToUser(receiver.getEmail(), "/queue/messages", response);

        // Create Notification
        com.nutzycraft.backend.entity.Notification notification = new com.nutzycraft.backend.entity.Notification();
        notification.setRecipient(receiver);
        notification.setTitle("New Message from " + sender.getFullName());
        
        String msgContent = content;
        if (msgContent != null && msgContent.length() > 50) {
            msgContent = msgContent.substring(0, 47) + "...";
        }
        notification.setMessage("You have received a new message: " + msgContent);
        notification.setType("INFO");
        try {
             notification.setLink("messages.html?userId=" + sender.getId() + "&name="
                            + java.net.URLEncoder.encode(sender.getFullName(),
                                            java.nio.charset.StandardCharsets.UTF_8.toString()));
        } catch (Exception e) {
             notification.setLink("messages.html");
        }
        notificationRepository.save(notification);

        // Send email notification based on the roles of sender and receiver
        String preview = (content != null && content.length() > 100)
                ? content.substring(0, 97) + "..."
                : content;
        String senderName   = sender.getFullName()   != null ? sender.getFullName()   : "Someone";
        String receiverName = receiver.getFullName() != null ? receiver.getFullName() : "there";

        // Freelancer → Client: notify the client
        if (sender.getRole() == User.Role.FREELANCER && receiver.getRole() == User.Role.CLIENT) {
            emailNotificationService.sendTemplateEmail(
                    receiver.getEmail(),
                    "msg-from-freelancer-to-client",
                    Map.of(
                            "freelancer_name",  senderName,
                            "client_name",      receiverName,
                            "message_preview",  preview
                    )
            );
        // Client → Freelancer: notify the freelancer
        } else if (sender.getRole() == User.Role.CLIENT && receiver.getRole() == User.Role.FREELANCER) {
            emailNotificationService.sendTemplateEmail(
                    receiver.getEmail(),
                    "msg-from-client-to-freelancer",
                    Map.of(
                            "freelancer_name",  receiverName,
                            "client_name",      senderName,
                            "message_preview",  preview
                    )
            );
        }

        return response;
    }

    public List<com.nutzycraft.backend.dto.MessageResponse> getChatHistory(String currentUserEmail, @NonNull Long otherUserId) {
        User currentUser = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        User otherUser = userRepository.findById(otherUserId)
                .orElseThrow(() -> new RuntimeException("Other user not found"));
        
        // Use new query method that excludes deleted messages
        List<ChatMessage> messages = chatRepository.findBySenderIdAndReceiverIdAndDeletedAtIsNullOrSenderIdAndReceiverIdAndDeletedAtIsNullOrderByTimestampAsc(
                currentUser.getId(), otherUserId,
                otherUserId, currentUser.getId()
        );

        return messages.stream().map(msg -> {
            boolean isMe = msg.getSenderId().equals(currentUser.getId());
            User sender = isMe ? currentUser : otherUser;
            
            return com.nutzycraft.backend.dto.MessageResponse.builder()
                .id(msg.getId())
                .content(msg.getContent())
                .timestamp(msg.getTimestamp())
                .receiverId(msg.getReceiverId())
                .read(msg.getReadAt() != null)
                .sender(com.nutzycraft.backend.dto.MessageResponse.UserSummary.builder()
                    .id(sender.getId())
                    .email(sender.getEmail())
                    .fullName(sender.getFullName())
                    .build())
                .build();
        }).collect(Collectors.toList());
    }

    /**
     * Marks every message the other user sent to the current user as read, and
     * notifies that other user (the original sender) via STOMP so their "Sent"
     * indicators flip to "Seen" in real time.
     */
    public void markConversationRead(String currentUserEmail, @NonNull Long otherUserId) {
        User currentUser = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        User otherUser = userRepository.findById(otherUserId)
                .orElseThrow(() -> new RuntimeException("Other user not found"));

        List<ChatMessage> unread = chatRepository.findBySenderIdAndReceiverIdAndReadAtIsNullAndDeletedAtIsNull(
                otherUserId, currentUser.getId());
        if (unread.isEmpty()) return;

        java.time.Instant now = java.time.Instant.now();
        unread.forEach(msg -> msg.setReadAt(now));
        chatRepository.saveAll(unread);

        // Tell the sender that this user (currentUser) has read their messages.
        java.util.Map<String, Object> receipt = new java.util.HashMap<>();
        receipt.put("type", "READ");
        receipt.put("readerId", currentUser.getId());
        messagingTemplate.convertAndSendToUser(otherUser.getEmail(), "/queue/read-receipts", receipt);
    }

    public List<ConversationDTO> getConversations(String currentUserEmail) {
        User currentUser = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Long currentUserId = currentUser.getId();
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(new Criteria().andOperator(
                        Criteria.where("deletedAt").is(null),
                        new Criteria().orOperator(
                                Criteria.where("senderId").is(currentUserId),
                                Criteria.where("receiverId").is(currentUserId)
                        )
                )),
                Aggregation.sort(Sort.Direction.DESC, "timestamp"),
                Aggregation.project("content", "timestamp")
                        .and(ConditionalOperators.when(Criteria.where("senderId").is(currentUserId))
                                .thenValueOf("receiverId")
                                .otherwiseValueOf("senderId"))
                        .as("partnerId"),
                Aggregation.group("partnerId")
                        .first("content").as("lastMessage")
                        .first("timestamp").as("lastMessageTime"),
                Aggregation.sort(Sort.Direction.DESC, "lastMessageTime"),
                Aggregation.limit(50)
        );

        AggregationResults<ConversationSummary> results =
                mongoTemplate.aggregate(aggregation, "messages", ConversationSummary.class);
        List<ConversationSummary> summaries = results.getMappedResults();
        if (summaries.isEmpty()) {
            return Collections.emptyList();
        }

        Set<Long> otherIds = summaries.stream()
                .map(ConversationSummary::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, User> otherUsersById = userRepository.findAllById(otherIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u));

        List<ConversationDTO> conversations = new ArrayList<>();
        for (ConversationSummary summary : summaries) {
            if (summary.getId() == null) continue;
            User otherUser = otherUsersById.get(summary.getId());
            if (otherUser != null) {
                conversations.add(ConversationDTO.builder()
                        .userId(otherUser.getId())
                        .name(otherUser.getFullName())
                        .lastMessage(summary.getLastMessage())
                        .lastMessageTime(summary.getLastMessageTime())
                        .build());
            }
        }

        return conversations;
    }

    @lombok.Data
    static class ConversationSummary {
        private Long id;
        private String lastMessage;
        private Instant lastMessageTime;
    }
}
