package com.nutzycraft.backend.service;

import com.nutzycraft.backend.dto.ConversationDTO;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.ChatRepository;
import com.nutzycraft.backend.repository.NotificationRepository;
import com.nutzycraft.backend.repository.UserRepository;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock private ChatRepository chatRepository;
    @Mock private UserRepository userRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private SimpMessagingTemplate messagingTemplate;
    @Mock private EmailNotificationService emailNotificationService;
    @Mock private MongoTemplate mongoTemplate;

    @Test
    void getConversations_usesMongoAggregationAndBatchUserLookup() {
        ChatService service = new ChatService(
                chatRepository, userRepository, notificationRepository,
                messagingTemplate, emailNotificationService, mongoTemplate);

        User me = new User();
        me.setId(1L);
        me.setEmail("me@example.com");

        User alice = new User();
        alice.setId(2L);
        alice.setFullName("Alice");

        User bob = new User();
        bob.setId(3L);
        bob.setFullName("Bob");

        ChatService.ConversationSummary s1 = new ChatService.ConversationSummary();
        s1.setId(3L);
        s1.setLastMessage("Hey from Bob");
        s1.setLastMessageTime(Instant.parse("2026-12-21T17:45:00Z"));

        ChatService.ConversationSummary s2 = new ChatService.ConversationSummary();
        s2.setId(2L);
        s2.setLastMessage("Hi from Alice");
        s2.setLastMessageTime(Instant.parse("2026-12-21T17:30:00Z"));

        when(userRepository.findByEmail("me@example.com")).thenReturn(Optional.of(me));
        when(mongoTemplate.aggregate(any(Aggregation.class), eq("messages"), eq(ChatService.ConversationSummary.class)))
                .thenReturn(new AggregationResults<>(List.of(s1, s2), new Document()));
        when(userRepository.findAllById(any())).thenReturn(List.of(alice, bob));

        List<ConversationDTO> result = service.getConversations("me@example.com");

        assertEquals(2, result.size());
        assertEquals(3L, result.get(0).getUserId());
        assertEquals("Bob", result.get(0).getName());
        assertEquals("Hey from Bob", result.get(0).getLastMessage());
        assertEquals(2L, result.get(1).getUserId());
        assertEquals("Alice", result.get(1).getName());
        verify(userRepository, times(1)).findAllById(any());
        verifyNoInteractions(chatRepository);
    }
}
