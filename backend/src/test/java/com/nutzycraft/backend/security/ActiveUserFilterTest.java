package com.nutzycraft.backend.security;

import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.UserRepository;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ActiveUserFilterTest {

    @Mock private UserRepository userRepository;
    @Mock private FilterChain filterChain;

    private void authAs(String email) {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .claim("email", email)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void suspendedUser_returns403AndClearsSecurityContext() throws Exception {
        ActiveUserFilter filter = new ActiveUserFilter(userRepository);
        authAs("banned@example.com");

        User banned = new User();
        banned.setEmail("banned@example.com");
        banned.setActive(false);
        when(userRepository.findByEmail("banned@example.com")).thenReturn(Optional.of(banned));

        MockHttpServletRequest req = new MockHttpServletRequest();
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, filterChain);

        assertEquals(403, res.getStatus());
        assertTrue(res.getContentAsString().contains("suspended"));
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(filterChain, never()).doFilter(req, res);
    }

    @Test
    void activeUser_passesThroughFilterChain() throws Exception {
        ActiveUserFilter filter = new ActiveUserFilter(userRepository);
        authAs("active@example.com");

        User active = new User();
        active.setEmail("active@example.com");
        active.setActive(true);
        when(userRepository.findByEmail("active@example.com")).thenReturn(Optional.of(active));

        MockHttpServletRequest req = new MockHttpServletRequest();
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, filterChain);

        assertEquals(200, res.getStatus());
        verify(filterChain, times(1)).doFilter(req, res);
    }

    @Test
    void unauthenticatedRequest_passesThroughFilterChain() throws Exception {
        ActiveUserFilter filter = new ActiveUserFilter(userRepository);
        MockHttpServletRequest req = new MockHttpServletRequest();
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, filterChain);

        verifyNoInteractions(userRepository);
        verify(filterChain, times(1)).doFilter(req, res);
    }
}
