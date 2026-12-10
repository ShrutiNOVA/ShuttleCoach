package com.badminton.backend.controller;

import com.badminton.backend.dto.request.CreatePracticeSessionRequest;
import com.badminton.backend.dto.request.TerminatePracticeSessionRequest;
import com.badminton.backend.dto.response.PracticeSessionCreatedResponse;
import com.badminton.backend.dto.response.PracticeSessionDetailResponse;
import com.badminton.backend.dto.response.PracticeSessionHistoryItemResponse;
import com.badminton.backend.dto.response.PracticeSessionProgressResponse;
import com.badminton.backend.security.CurrentProfileProvider;
import com.badminton.backend.service.PracticeSessionService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/practice-sessions")
public class PracticeSessionController {
    private final PracticeSessionService practiceSessionService;
    private final CurrentProfileProvider currentProfileProvider;

    public PracticeSessionController(PracticeSessionService practiceSessionService,
                                     CurrentProfileProvider currentProfileProvider) {
        this.practiceSessionService = practiceSessionService;
        this.currentProfileProvider = currentProfileProvider;
    }

    @PostMapping
    public ResponseEntity<PracticeSessionCreatedResponse> create(
            @Valid @RequestBody CreatePracticeSessionRequest request) {
        PracticeSessionCreatedResponse created = practiceSessionService.createPracticeSession(
                currentProfileProvider.getCurrentProfileId(), request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public Page<PracticeSessionHistoryItemResponse> history(
            @PageableDefault(size = 20, sort = "createdAt", direction = org.springframework.data.domain.Sort.Direction.DESC)
            Pageable pageable) {
        return practiceSessionService.getSessionHistory(currentProfileProvider.getCurrentProfileId(), pageable);
    }

    @GetMapping("/{sessionId}")
    public PracticeSessionDetailResponse get(@PathVariable UUID sessionId) {
        return practiceSessionService.getSessionDetails(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @GetMapping("/{sessionId}/progress")
    public PracticeSessionProgressResponse progress(@PathVariable UUID sessionId) {
        return practiceSessionService.getSessionProgress(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/start")
    public PracticeSessionDetailResponse start(@PathVariable UUID sessionId) {
        return practiceSessionService.startPracticeSession(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/preparation/complete")
    public PracticeSessionDetailResponse completePreparation(@PathVariable UUID sessionId) {
        return practiceSessionService.completePreparation(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/move/complete")
    public PracticeSessionDetailResponse completeMove(@PathVariable UUID sessionId) {
        return practiceSessionService.completeMove(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/shot/complete")
    public PracticeSessionDetailResponse completeShot(@PathVariable UUID sessionId) {
        return practiceSessionService.completeShot(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/return-centre/confirm")
    public PracticeSessionDetailResponse confirmReturnCentre(@PathVariable UUID sessionId) {
        return practiceSessionService.confirmReturnCentre(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/recovery/start")
    public PracticeSessionDetailResponse startRecovery(@PathVariable UUID sessionId) {
        return practiceSessionService.startRecovery(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/recovery/complete")
    public PracticeSessionDetailResponse completeRecovery(@PathVariable UUID sessionId) {
        return practiceSessionService.completeRecovery(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/pause")
    public PracticeSessionDetailResponse pause(@PathVariable UUID sessionId) {
        return practiceSessionService.pauseSession(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/resume")
    public PracticeSessionDetailResponse resume(@PathVariable UUID sessionId) {
        return practiceSessionService.resumeSession(currentProfileProvider.getCurrentProfileId(), sessionId);
    }

    @PostMapping("/{sessionId}/terminate")
    public PracticeSessionDetailResponse terminate(@PathVariable UUID sessionId,
            @Valid @RequestBody TerminatePracticeSessionRequest request) {
        return practiceSessionService.terminateSessionEarly(
                currentProfileProvider.getCurrentProfileId(), sessionId, request.reason());
    }
}
