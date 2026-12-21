package com.nutzycraft.backend.dto;

import lombok.Data;
import lombok.Builder;
import java.time.Instant;

@Data
@Builder
public class ConversationDTO {
    private Long userId;
    private String name;
    private String lastMessage;
    private Instant lastMessageTime;
}
