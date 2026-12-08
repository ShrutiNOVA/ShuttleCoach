package com.badminton.backend.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CurrentUserProviderTest {
    private final CurrentUserProvider provider = new CurrentUserProvider();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void returnsUuidFromAuthenticatedJwtSubject() {
        UUID expected = UUID.randomUUID();
        authenticate(jwt(expected.toString()));

        assertEquals(expected, provider.getCurrentUserId());
    }

    @Test
    void missingAuthenticationThrowsCredentialsException() {
        assertThrows(AuthenticationCredentialsNotFoundException.class, provider::getCurrentUserId);
    }

    @Test
    void unauthenticatedContextThrowsCredentialsException() {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.unauthenticated("user", "password"));

        assertThrows(AuthenticationCredentialsNotFoundException.class, provider::getCurrentUserId);
    }

    @Test
    void missingSubjectThrowsBadCredentialsException() {
        authenticate(jwt(null));

        assertThrows(BadCredentialsException.class, provider::getCurrentUserId);
    }

    @Test
    void malformedUuidSubjectThrowsBadCredentialsException() {
        authenticate(jwt("not-a-uuid"));

        assertThrows(BadCredentialsException.class, provider::getCurrentUserId);
    }

    @Test
    void nonJwtPrincipalThrowsBadCredentialsException() {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated("user", "password", java.util.List.of()));

        assertThrows(BadCredentialsException.class, provider::getCurrentUserId);
    }

    private void authenticate(Jwt jwt) {
        JwtAuthenticationToken authentication = new JwtAuthenticationToken(jwt);
        authentication.setAuthenticated(true);
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private Jwt jwt(String subject) {
        Jwt.Builder builder = Jwt.withTokenValue("test-token")
                .header("alg", "RS256")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60));
        if (subject != null) {
            builder.subject(subject);
        }
        return builder.build();
    }
}
