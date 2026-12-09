package com.badminton.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.oauth2.jwt.Jwt;
import java.time.Instant;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@WebMvcTest(SecurityConfigTest.ProtectedTestController.class)
@Import({SecurityConfig.class, SecurityConfigTest.TestControllerConfig.class})
@TestPropertySource(properties = {
        "supabase.url=https://example.supabase.co",
        "supabase.jwt.issuer=https://example.supabase.co/auth/v1"
})
class SecurityConfigTest {
    private static final Instant FIXED_FIXTURE_TIME = Instant.parse("2030-01-01T00:00:00Z");

    @Autowired
    private MockMvc mockMvc;

    @Test
    void protectedEndpointRejectsMissingToken() throws Exception {
        mockMvc.perform(get("/test/protected"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointRejectsMalformedBearerToken() throws Exception {
        mockMvc.perform(get("/test/protected")
                        .header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void authenticatedJwtPrincipalCanReachProtectedEndpoint() throws Exception {
        mockMvc.perform(get("/test/protected")
                        .with(jwt().jwt(token -> token
                                .issuer("https://example.supabase.co/auth/v1")
                                .audience(java.util.List.of("authenticated"))))
                        .accept(MediaType.TEXT_PLAIN))
                .andExpect(status().isOk());
    }

    @Test
    void jwtSubjectValidatorRequiresCanonicalUuid() {
        assertFalse(SecurityConfig.uuidSubjectValidator().validate(jwtWithSubject(
                java.util.UUID.randomUUID().toString())).hasErrors());
        assertTrue(SecurityConfig.uuidSubjectValidator().validate(jwtWithSubject("not-a-uuid")).hasErrors());
        assertTrue(SecurityConfig.uuidSubjectValidator().validate(jwtWithSubject(null)).hasErrors());
    }

    @Test
    void jwtAudienceValidatorRequiresAuthenticatedAudience() {
        Jwt valid = Jwt.withTokenValue("test-token").header("alg", "RS256")
                .audience(java.util.List.of("authenticated")).build();
        Jwt invalid = Jwt.withTokenValue("test-token").header("alg", "RS256")
                .audience(java.util.List.of("other")).build();

        assertFalse(SecurityConfig.authenticatedAudienceValidator().validate(valid).hasErrors());
        assertTrue(SecurityConfig.authenticatedAudienceValidator().validate(invalid).hasErrors());
    }

    @Test
    void jwtValidatorChecksIssuerAndExpiration() {
        String issuer = "https://example.supabase.co/auth/v1";
        Instant referenceTime = Instant.now();
        assertFalse(SecurityConfig.tokenValidator(issuer).validate(jwtClaims(
                issuer, "authenticated", referenceTime, false)).hasErrors());
        assertTrue(SecurityConfig.tokenValidator(issuer).validate(jwtClaims(
                "https://wrong.example/issuer", "authenticated", referenceTime, false)).hasErrors());
        assertTrue(SecurityConfig.tokenValidator(issuer).validate(jwtClaims(
                issuer, "authenticated", referenceTime, true)).hasErrors());
    }

    private Jwt jwtWithSubject(String subject) {
        Jwt.Builder builder = Jwt.withTokenValue("test-token")
                .header("alg", "RS256")
                .issuer("https://example.supabase.co/auth/v1")
                .audience(java.util.List.of("authenticated"))
                .issuedAt(FIXED_FIXTURE_TIME)
                .expiresAt(FIXED_FIXTURE_TIME.plusSeconds(60));
        if (subject != null) {
            builder.subject(subject);
        }
        return builder.build();
    }

    private Jwt jwtClaims(String issuer, String audience, Instant referenceTime, boolean expired) {
        Instant issuedAt = referenceTime.minusSeconds(120);
        Instant expiresAt = expired
                ? referenceTime.minusSeconds(60)
                : referenceTime.plusSeconds(60);
        return Jwt.withTokenValue("test-token")
                .header("alg", "RS256")
                .issuer(issuer)
                .subject(java.util.UUID.randomUUID().toString())
                .audience(java.util.List.of(audience))
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .build();
    }

    @RestController
    static class ProtectedTestController {
        @GetMapping("/test/protected")
        String protectedEndpoint() {
            return "ok";
        }
    }

    @TestConfiguration
    static class TestControllerConfig {
        @Bean
        ProtectedTestController protectedTestController() {
            return new ProtectedTestController();
        }
    }
}
