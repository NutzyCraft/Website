package com.nutzycraft.backend.security;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

/**
 * Resolves the identity of the calling user from the verified Clerk JWT.
 *
 * Controllers must use this instead of trusting a client-supplied email
 * (query param or request body field) — those can be set to any value by
 * the caller and allow acting on behalf of other users.
 */
public final class CurrentUser {

    private CurrentUser() {
    }

    /**
     * Extracts the user's email from a verified Clerk JWT, checking standard
     * and fallback email claim names consistently across HTTP and WebSocket auth.
     */
    public static String emailFromJwt(Jwt jwt) {
        if (jwt == null) {
            return null;
        }
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            email = jwt.getClaimAsString("email_address");
        }
        if (email == null || email.isBlank()) {
            email = jwt.getClaimAsString("primary_email");
        }
        return (email != null && !email.isBlank()) ? email.trim() : null;
    }

    /**
     * @return the email claim of the authenticated Clerk session token.
     * @throws ResponseStatusException 401 if there is no authenticated JWT
     *         or it carries no email claim.
     */
    public static String email() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
            String email = emailFromJwt(jwt);
            if (email != null) {
                return email;
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated email not available");
    }

    /**
     * @return the email claim of the authenticated Clerk session token, or null if anonymous.
     */
    public static String optionalEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
            return emailFromJwt(jwt);
        }
        return null;
    }

    /**
     * @return true if the current authenticated user holds ROLE_ADMIN.
     */
    public static boolean isAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
