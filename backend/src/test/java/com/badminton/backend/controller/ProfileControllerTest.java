package com.badminton.backend.controller;

import com.badminton.backend.entity.Profile;
import com.badminton.backend.security.CurrentProfileProvider;
import com.badminton.backend.service.ProfileService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProfileController.class)
@Import({com.badminton.backend.config.SecurityConfig.class, ApiExceptionHandler.class})
@TestPropertySource(properties = {
        "supabase.url=https://example.supabase.co",
        "supabase.jwt.issuer=https://example.supabase.co/auth/v1"
})
class ProfileControllerTest {
    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    ProfileService profileService;

    @MockitoBean
    CurrentProfileProvider currentProfileProvider;

    @MockitoBean
    JwtDecoder jwtDecoder;

    @Test
    void profileRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/profile"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.details").isEmpty());
    }

    @Test
    void returnsAuthenticatedProfileResponseWithoutEntityId() throws Exception {
        UUID profileId = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        OffsetDateTime createdAt = OffsetDateTime.parse("2026-01-02T03:04:05Z");
        OffsetDateTime updatedAt = OffsetDateTime.parse("2026-02-03T04:05:06Z");
        Profile profile = new Profile();
        profile.setId(profileId);
        profile.setFullName("Test Player");
        profile.setAvatarUrl("https://example.test/avatar.png");
        profile.setCreatedAt(createdAt);
        profile.setUpdatedAt(updatedAt);
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(profileId);
        when(profileService.getProfileById(profileId)).thenReturn(Optional.of(profile));

        mockMvc.perform(get("/api/profile").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Test Player"))
                .andExpect(jsonPath("$.avatarUrl").value("https://example.test/avatar.png"))
                .andExpect(jsonPath("$.createdAt").value(createdAt.toString()))
                .andExpect(jsonPath("$.updatedAt").value(updatedAt.toString()))
                .andExpect(jsonPath("$.id").doesNotExist());

        verify(profileService).getProfileById(profileId);
    }

    @Test
    void missingProfileReturnsNotFound() throws Exception {
        UUID profileId = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(profileId);
        when(profileService.getProfileById(profileId)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/profile").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.message").value("The requested resource was not found"));
    }

    @Test
    void accessDeniedDuringProfileResolutionReturnsForbidden() throws Exception {
        when(currentProfileProvider.getCurrentProfileId())
                .thenThrow(new AccessDeniedException("private ownership detail"));

        mockMvc.perform(get("/api/profile").with(jwt()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.message").value("The operation is not permitted"))
                .andExpect(jsonPath("$.details").isEmpty());
    }
}
