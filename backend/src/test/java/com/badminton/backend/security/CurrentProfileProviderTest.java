package com.badminton.backend.security;

import com.badminton.backend.entity.Profile;
import com.badminton.backend.repository.ProfileRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CurrentProfileProviderTest {
    private final CurrentUserProvider currentUserProvider = mock(CurrentUserProvider.class);
    private final ProfileRepository profileRepository = mock(ProfileRepository.class);
    private final CurrentProfileProvider provider = new CurrentProfileProvider(currentUserProvider, profileRepository);

    @org.junit.jupiter.api.AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void resolvesAuthenticatedUserToMatchingProfile() {
        UUID userId = UUID.randomUUID();
        Profile profile = new Profile();
        profile.setId(userId);
        when(currentUserProvider.getCurrentUserId()).thenReturn(userId);
        when(profileRepository.findById(userId)).thenReturn(Optional.of(profile));

        assertEquals(profile, provider.getCurrentProfile());
        verify(profileRepository).findById(userId);
    }

    @Test
    void missingProfileIsRejected() {
        UUID userId = UUID.randomUUID();
        when(currentUserProvider.getCurrentUserId()).thenReturn(userId);
        when(profileRepository.findById(userId)).thenReturn(Optional.empty());

        assertThrows(UsernameNotFoundException.class, provider::getCurrentProfile);
    }
}
