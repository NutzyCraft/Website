package com.nutzycraft.backend.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.Data;
import java.time.Instant;

@Data
@Document(collection = "messages")
public class ChatMessage {
    @Id
    private String id;
    private Long senderId;
    private Long receiverId;
    private String content;
    private Instant timestamp = Instant.now();
    private Instant deletedAt;
    // When the receiver read the message; null means delivered/"Sent" but not yet seen.
    private Instant readAt;
}
