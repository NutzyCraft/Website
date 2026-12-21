package com.nutzycraft.backend.config;

import com.nutzycraft.backend.security.ActiveUserFilter;
import com.nutzycraft.backend.security.CurrentUser;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.ArrayList;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final CorsConfigurationSource corsConfigurationSource;
    private final ActiveUserFilter activeUserFilter;

    @Value("${app.admin.email}")
    private String adminEmail;

    public SecurityConfig(CorsConfigurationSource corsConfigurationSource, ActiveUserFilter activeUserFilter) {
        this.corsConfigurationSource = corsConfigurationSource;
        this.activeUserFilter = activeUserFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        JwtAuthenticationConverter jwtAuthConverter = new JwtAuthenticationConverter();
        jwtAuthConverter.setJwtGrantedAuthoritiesConverter(jwt -> {
            List<GrantedAuthority> authorities = new ArrayList<>();
            authorities.add(new SimpleGrantedAuthority("ROLE_USER"));
            // Grant ADMIN only to the configured admin email. The email claim comes
            // from a Clerk-signature-verified JWT, so it cannot be forged by the client.
            String email = CurrentUser.emailFromJwt(jwt);
            if (email != null && email.equalsIgnoreCase(adminEmail)) {
                authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
            }
            return authorities;
        });

        http
                // CORS — use the centralized CorsConfigurationSource from CorsConfig
                .cors(cors -> cors.configurationSource(corsConfigurationSource))

                // CSRF disabled — stateless API
                .csrf(csrf -> csrf.disable())

                // Stateless sessions — no server-side session
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Authorization rules
                .authorizeHttpRequests(auth -> auth
                        // Public endpoints — no token required
                        .requestMatchers("/actuator/health").permitAll()
                        // Static frontend resources
                        .requestMatchers(
                                "/", "/*.html", "/*.css", "/*.js", "/*.jpg", "/*.png",
                                "/*.ico", "/*.svg", "/*.json", "/*.woff", "/*.woff2"
                        ).permitAll()
                        // WebSocket upgrade — auth deferred to STOMP ChannelInterceptor
                        .requestMatchers("/ws/**").permitAll()
                        // Protected user-scoped endpoints under /api/jobs and /api/freelancers
                        .requestMatchers(HttpMethod.GET, "/api/jobs/my-jobs", "/api/freelancers/me").authenticated()
                        // Personal freelancer portfolio & KYC submission endpoints require sign-in
                        .requestMatchers(
                                "/api/freelancers/me/kyc",
                                "/api/freelancers/me/kyc/**",
                                "/api/freelancers/me/portfolio",
                                "/api/freelancers/me/portfolio/**",
                                "/api/freelancers/*/portfolio",
                                "/api/freelancers/user/*/portfolio"
                        ).authenticated()
                        // Public API endpoints that should remain accessible
                        .requestMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/*", "/api/jobs/search/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/freelancers", "/api/freelancers/*", "/api/freelancers/user/*", "/api/freelancers/search/**").permitAll()
                        .requestMatchers("/api/contact/**").permitAll()
                        .requestMatchers("/api/portfolio/**").permitAll()
                        // PayHere server-to-server webhook verified via MD5 merchant signature
                        .requestMatchers(HttpMethod.POST, "/api/payment/payhere/notify").permitAll()
                        // Clerk webhooks are authenticated via Svix signature verification
                        // inside the controller, not a bearer JWT
                        .requestMatchers("/api/webhooks/**").permitAll()
                        // Admin endpoints require the ADMIN role, not just any logged-in user
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        // All other API endpoints require authentication
                        .requestMatchers("/api/**").authenticated()
                        // Everything else (static files served by Spring) is public
                        .anyRequest().permitAll()
                )

                // Verify Clerk-issued JWTs via JWKS (configured in application.properties)
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthConverter)))
                // Reject suspended/banned accounts even if their JWT is still valid
                .addFilterAfter(activeUserFilter, BearerTokenAuthenticationFilter.class);

        return http.build();
    }
}
