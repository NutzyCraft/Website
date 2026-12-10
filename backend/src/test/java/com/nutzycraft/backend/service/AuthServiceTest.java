package com.nutzycraft.backend.service;

import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.ClientRepository;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private FreelancerRepository freelancerRepository;
    @Mock private ClientRepository clientRepository;

    private final EmailNotificationService noopEmail = new EmailNotificationService(null) {
        @Override
        public void sendTemplateEmail(String recipientEmail, String templateName, Map<String, Object> variables) {
            // no-op for unit test
        }
    };

    @Test
    void syncUser_blocksNonAdminFromClaimingAdminRole() {
        AuthService authService = new AuthService(
                userRepository, freelancerRepository, clientRepository, null, noopEmail);
        ReflectionTestUtils.setField(authService, "ADMIN_EMAIL", "admin@nutzycraft.com");

        when(userRepository.findByProviderId("sub_1")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("attacker@example.com")).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                authService.syncUser("sub_1", "attacker@example.com", "Attacker", null, "ADMIN"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void syncUser_grantsAdminOnlyToConfiguredAdminEmail() {
        AuthService authService = new AuthService(
                userRepository, freelancerRepository, clientRepository, null, noopEmail);
        ReflectionTestUtils.setField(authService, "ADMIN_EMAIL", "admin@nutzycraft.com");

        when(userRepository.findByProviderId("sub_admin")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("admin@nutzycraft.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        var res = authService.syncUser("sub_admin", "admin@nutzycraft.com", "Admin", null, "CLIENT");
        assertEquals("ADMIN", res.getRole());
        assertTrue(res.isNew());
    }
}
