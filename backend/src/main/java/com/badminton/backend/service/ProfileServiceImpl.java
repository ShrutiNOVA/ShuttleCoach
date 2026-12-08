package com.badminton.backend.service;

import com.badminton.backend.entity.Profile;
import com.badminton.backend.repository.ProfileRepository;
import com.badminton.backend.security.CurrentProfileProvider;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

@Service
public class ProfileServiceImpl implements ProfileService {
    private final ProfileRepository profileRepository;
    private final CurrentProfileProvider currentProfileProvider;

    public ProfileServiceImpl(ProfileRepository profileRepository, CurrentProfileProvider currentProfileProvider) {
        this.profileRepository = profileRepository;
        this.currentProfileProvider = currentProfileProvider;
    }

    @Override
    public Optional<Profile> getProfileById(UUID id) {
        if (id == null || !currentProfileProvider.getCurrentProfileId().equals(id)) {
            throw new AccessDeniedException("Requested profile does not match the authenticated user");
        }
        return profileRepository.findById(id);
    }
}
