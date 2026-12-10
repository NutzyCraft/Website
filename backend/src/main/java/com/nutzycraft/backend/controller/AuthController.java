package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.AuthDTOs.SyncRequest;
import com.nutzycraft.backend.dto.AuthDTOs.SyncResponse;
import com.nutzycraft.backend.security.CurrentUser;
import com.nutzycraft.backend.service.AuthService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Slf4j
public class AuthController {

    @Autowired
    private AuthService authService;

    /**
     * Synchronize a Clerk identity with the local database.
     *
     * This is the ONLY auth endpoint. It requires a valid Clerk-issued JWT,
     * verified by Spring Security's OAuth2 Resource Server filter before this
     * method is invoked. The session token must include a custom "email" claim
     * (configured in the Clerk Dashboard under Sessions -> Customize session token).
     *
     * Flow:
     * 1. Frontend signs in/up via Clerk (email/password or Google OAuth)
     * 2. Frontend calls POST /api/auth/sync with the JWT and desired role
     * 3. Backend extracts sub/email/name from the JWT, syncs with local DB
     * 4. Returns the user's local profile (id, email, fullName, role, isNew)
     */
    @PostMapping("/sync")
    public ResponseEntity<?> syncUser(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody(required = false) SyncRequest request) {
        try {
            String providerId = jwt.getSubject(); // Clerk user ID
            String email = CurrentUser.emailFromJwt(jwt);

            String name = jwt.getClaimAsString("name");
            if (name == null || name.isBlank()) {
                String firstName = jwt.getClaimAsString("first_name");
                String lastName = jwt.getClaimAsString("last_name");
                if (firstName != null || lastName != null) {
                    name = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
                }
            }

            String picture = jwt.getClaimAsString("picture");
            if (picture == null || picture.isBlank()) {
                picture = jwt.getClaimAsString("image_url");
            }

            if (email == null || email.isBlank()) {
                throw new RuntimeException("Session does not contain an email.");
            }

            String role = (request != null) ? request.getRole() : null;

            SyncResponse response = authService.syncUser(providerId, email, name, picture, role);
            return ResponseEntity.ok(response);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to sync Clerk user: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "SyncFailed",
                    "message", e.getMessage() != null ? e.getMessage() : "Authentication sync failed"));
        }
    }

}
