package com.badminton.backend.controller;

import com.badminton.backend.dto.response.ProfileResponse;
import com.badminton.backend.entity.Profile;
import com.badminton.backend.security.CurrentProfileProvider;
import com.badminton.backend.service.ProfileService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final ProfileService profileService;
    private final CurrentProfileProvider currentProfileProvider;

    public ProfileController(ProfileService profileService, CurrentProfileProvider currentProfileProvider) {
        this.profileService = profileService;
        this.currentProfileProvider = currentProfileProvider;
    }

    @GetMapping
    public ResponseEntity<ProfileResponse> getCurrentProfile() {
        Profile profile = profileService.getProfileById(currentProfileProvider.getCurrentProfileId())
                .orElseThrow(() -> new java.util.NoSuchElementException("Profile not found"));
        return ResponseEntity.ok(new ProfileResponse(profile.getFullName(),
                profile.getAvatarUrl(), profile.getCreatedAt(), profile.getUpdatedAt()));
    }
}
