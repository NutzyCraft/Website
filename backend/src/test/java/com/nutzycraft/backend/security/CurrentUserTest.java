package com.nutzycraft.backend.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class CurrentUserTest {

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void emailFromJwt_supportsFallbackClaims() {
        Jwt primary = Jwt.withTokenValue("t1")
                .header("alg", "none")
                .claim("email", "user@nutzycraft.com")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60))
                .build();
        assertEquals("user@nutzycraft.com", CurrentUser.emailFromJwt(primary));

        Jwt fallback = Jwt.withTokenValue("t2")
                .header("alg", "none")
                .claims(c -> c.putAll(Map.of("email_address", "alt@nutzycraft.com")))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60))
                .build();
        assertEquals("alt@nutzycraft.com", CurrentUser.emailFromJwt(fallback));
    }

    @Test
    void email_throwsUnauthorizedWhenMissing() {
        SecurityContextHolder.clearContext();
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, CurrentUser::email);
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());

        Jwt noEmail = Jwt.withTokenValue("t3")
                .header("alg", "none")
                .subject("user_123")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60))
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(noEmail));
        ResponseStatusException ex2 = assertThrows(ResponseStatusException.class, CurrentUser::email);
        assertEquals(HttpStatus.UNAUTHORIZED, ex2.getStatusCode());
    }
}
