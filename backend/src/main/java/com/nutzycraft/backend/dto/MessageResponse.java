package com.nutzycraft.backend.dto;

import lombok.Builder;
import lombok.Data;
import java.time.Instant;

@Data
@Builder
public class MessageResponse {
    private String id;
    private String content;
    private Instant timestamp;
    private UserSummary sender;
    private Long receiverId;
    // True once the receiver has seen the message ("Seen" vs "Sent").
    private boolean read;

    @Data
    @Builder
    public static class UserSummary {
        private Long id;
        private String email;
        private String fullName;
    }
}
