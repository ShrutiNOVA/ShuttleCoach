package com.badminton.backend.security;

import com.badminton.backend.entity.Profile;
import com.badminton.backend.repository.ProfileRepository;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class CurrentProfileProvider {
    private final CurrentUserProvider currentUserProvider;
    private final ProfileRepository profileRepository;

    public CurrentProfileProvider(CurrentUserProvider currentUserProvider, ProfileRepository profileRepository) {
        this.currentUserProvider = currentUserProvider;
        this.profileRepository = profileRepository;
    }

    public Profile getCurrentProfile() {
        UUID authenticatedUserId = currentUserProvider.getCurrentUserId();
        return profileRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new UsernameNotFoundException(
                        "No profile exists for authenticated user " + authenticatedUserId));
    }

    public UUID getCurrentProfileId() {
        return getCurrentProfile().getId();
    }
}
