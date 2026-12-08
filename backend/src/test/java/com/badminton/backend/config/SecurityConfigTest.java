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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SecurityConfigTest.ProtectedTestController.class)
@Import({SecurityConfig.class, SecurityConfigTest.TestControllerConfig.class})
@TestPropertySource(properties = {
        "supabase.url=https://example.supabase.co",
        "supabase.jwt.issuer=https://example.supabase.co/auth/v1"
})
class SecurityConfigTest {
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
                .andExpect(status().isUnauthorized());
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
