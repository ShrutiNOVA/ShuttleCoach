package com.badminton.backend.controller;

import com.badminton.backend.dto.request.CreatePracticeSessionRequest;
import com.badminton.backend.dto.response.PracticeSessionDetailResponse;
import com.badminton.backend.dto.response.PracticeSessionCreatedResponse;
import com.badminton.backend.dto.response.PracticeSessionHistoryItemResponse;
import com.badminton.backend.dto.response.PracticeSessionProgressResponse;
import com.badminton.backend.security.CurrentProfileProvider;
import com.badminton.backend.service.PracticeSessionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PracticeSessionController.class)
@Import({com.badminton.backend.config.SecurityConfig.class, ApiExceptionHandler.class})
@TestPropertySource(properties = {
        "supabase.url=https://example.supabase.co",
        "supabase.jwt.issuer=https://example.supabase.co/auth/v1"
})
class PracticeSessionControllerTest {
    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    PracticeSessionService practiceSessionService;

    @MockitoBean
    CurrentProfileProvider currentProfileProvider;

    @MockitoBean
    JwtDecoder jwtDecoder;

    @Test
    void createRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/api/practice-sessions")
                        .contentType("application/json")
                        .content(validCreateBody()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        verifyNoInteractions(practiceSessionService, currentProfileProvider);
    }

    @Test
    void createValidatesBodyAndReturnsCreatedLocation() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(ownerId);
        PracticeSessionCreatedResponse created = new PracticeSessionCreatedResponse();
        created.setId(sessionId);
        created.setStatus("CREATED");
        when(practiceSessionService.createPracticeSession(any(), any(CreatePracticeSessionRequest.class)))
                .thenReturn(created);

        mockMvc.perform(post("/api/practice-sessions")
                        .with(jwt())
                        .contentType("application/json")
                        .content(validCreateBody()))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/practice-sessions/" + sessionId))
                .andExpect(jsonPath("$.id").value(sessionId.toString()));

        verify(practiceSessionService).createPracticeSession(
                org.mockito.ArgumentMatchers.eq(ownerId), any(CreatePracticeSessionRequest.class));
    }

    @Test
    void invalidCreateBodyReturnsConsistentValidationError() throws Exception {
        mockMvc.perform(post("/api/practice-sessions")
                        .with(jwt())
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.message").value("Request validation failed"));
    }

    @Test
    void invalidLifecycleTransitionReturnsConflictWithoutInternalMessage() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(ownerId);
        when(practiceSessionService.startPracticeSession(ownerId, sessionId))
                .thenThrow(new IllegalStateException("private lifecycle detail"));

        mockMvc.perform(post("/api/practice-sessions/{sessionId}/start", sessionId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"))
                .andExpect(jsonPath("$.message").value(
                        "The requested operation conflicts with current state"));
    }

    @Test
    void historyDetailsAndProgressUseAuthenticatedOwnerAndReturnTheirContracts() throws Exception {
        UUID ownerId = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        UUID sessionId = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(ownerId);

        PracticeSessionHistoryItemResponse historyItem = new PracticeSessionHistoryItemResponse();
        historyItem.setId(sessionId);
        historyItem.setStatus("CREATED");
        historyItem.setPlannedRepetitions(3);
        historyItem.setCompletedRepetitions(0);
        when(practiceSessionService.getSessionHistory(eq(ownerId), any()))
                .thenReturn(new PageImpl<>(List.of(historyItem),
                        PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "createdAt")), 1));

        PracticeSessionDetailResponse detail = detail(sessionId);
        when(practiceSessionService.getSessionDetails(ownerId, sessionId)).thenReturn(detail);

        PracticeSessionProgressResponse progress = new PracticeSessionProgressResponse();
        progress.setSessionId(sessionId);
        progress.setStatus("CREATED");
        progress.setPlannedRepetitions(3);
        progress.setCompletedRepetitions(0);
        progress.setSessionComplete(false);
        when(practiceSessionService.getSessionProgress(ownerId, sessionId)).thenReturn(progress);

        mockMvc.perform(get("/api/practice-sessions?page=0&size=5").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(sessionId.toString()))
                .andExpect(jsonPath("$.content[0].status").value("CREATED"))
                .andExpect(jsonPath("$.size").value(5));
        mockMvc.perform(get("/api/practice-sessions/{sessionId}", sessionId).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(sessionId.toString()))
                .andExpect(jsonPath("$.sequenceSteps").isArray());
        mockMvc.perform(get("/api/practice-sessions/{sessionId}/progress", sessionId).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionId").value(sessionId.toString()))
                .andExpect(jsonPath("$.sessionComplete").value(false));

        verify(practiceSessionService).getSessionHistory(eq(ownerId),
                eq(PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "createdAt"))));
        verify(practiceSessionService).getSessionDetails(ownerId, sessionId);
        verify(practiceSessionService).getSessionProgress(ownerId, sessionId);
    }

    @Test
    void lifecycleEndpointsDelegateToServiceWithAuthenticatedOwner() throws Exception {
        UUID ownerId = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        UUID sessionId = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(ownerId);
        PracticeSessionDetailResponse result = detail(sessionId);
        when(practiceSessionService.startPracticeSession(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.completePreparation(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.completeMove(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.completeShot(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.confirmReturnCentre(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.startRecovery(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.completeRecovery(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.pauseSession(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.resumeSession(ownerId, sessionId)).thenReturn(result);
        when(practiceSessionService.terminateSessionEarly(ownerId, sessionId, "test stop"))
                .thenReturn(result);

        for (String path : List.of(
                "start", "preparation/complete", "move/complete", "shot/complete",
                "return-centre/confirm", "recovery/start", "recovery/complete", "pause", "resume")) {
            mockMvc.perform(post("/api/practice-sessions/{sessionId}/" + path, sessionId).with(jwt()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(sessionId.toString()));
        }
        mockMvc.perform(post("/api/practice-sessions/{sessionId}/terminate", sessionId)
                        .with(jwt()).contentType("application/json")
                        .content("{\"reason\":\"test stop\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(sessionId.toString()));

        verify(practiceSessionService).startPracticeSession(ownerId, sessionId);
        verify(practiceSessionService).completePreparation(ownerId, sessionId);
        verify(practiceSessionService).completeMove(ownerId, sessionId);
        verify(practiceSessionService).completeShot(ownerId, sessionId);
        verify(practiceSessionService).confirmReturnCentre(ownerId, sessionId);
        verify(practiceSessionService).startRecovery(ownerId, sessionId);
        verify(practiceSessionService).completeRecovery(ownerId, sessionId);
        verify(practiceSessionService).pauseSession(ownerId, sessionId);
        verify(practiceSessionService).resumeSession(ownerId, sessionId);
        verify(practiceSessionService).terminateSessionEarly(ownerId, sessionId, "test stop");
    }

    @Test
    void missingOrCrossUserSessionIsHiddenAsNotFound() throws Exception {
        UUID authenticatedOwner = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        UUID otherOwnersSession = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(authenticatedOwner);
        when(practiceSessionService.getSessionDetails(authenticatedOwner, otherOwnersSession))
                .thenThrow(new NoSuchElementException("private record detail"));

        mockMvc.perform(get("/api/practice-sessions/{sessionId}", otherOwnersSession).with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.message").value("The requested resource was not found"))
                .andExpect(jsonPath("$.details").isEmpty());

        verify(practiceSessionService).getSessionDetails(authenticatedOwner, otherOwnersSession);
    }

    @Test
    void forbiddenOwnershipFailureUsesStandardErrorResponse() throws Exception {
        UUID sessionId = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
        when(currentProfileProvider.getCurrentProfileId())
                .thenThrow(new AccessDeniedException("private ownership detail"));

        mockMvc.perform(get("/api/practice-sessions/{sessionId}", sessionId).with(jwt()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.message").value("The operation is not permitted"))
                .andExpect(jsonPath("$.details").isEmpty());
    }

    @Test
    void invalidSessionIdAndInvalidTerminationReasonReturnBadRequest() throws Exception {
        mockMvc.perform(get("/api/practice-sessions/not-a-uuid").with(jwt()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));

        mockMvc.perform(post("/api/practice-sessions/{sessionId}/terminate",
                        UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"))
                        .with(jwt()).contentType("application/json")
                        .content("{\"reason\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.details.reason").exists());
    }

    @Test
    void recoveryStartConflictReturnsGenericConflictResponse() throws Exception {
        UUID ownerId = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
        UUID sessionId = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(ownerId);
        when(practiceSessionService.startRecovery(ownerId, sessionId))
                .thenThrow(new IllegalStateException("private timer state"));

        mockMvc.perform(post("/api/practice-sessions/{sessionId}/recovery/start", sessionId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"))
                .andExpect(jsonPath("$.message").value(
                        "The requested operation conflicts with current state"))
                .andExpect(jsonPath("$.details").isEmpty());
    }

    private PracticeSessionDetailResponse detail(UUID sessionId) {
        PracticeSessionDetailResponse detail = new PracticeSessionDetailResponse();
        detail.setId(sessionId);
        detail.setStatus("IN_PROGRESS");
        detail.setCurrentPhase("MOVE");
        detail.setSequenceSteps(List.of());
        return detail;
    }

    private String validCreateBody() {
        return """
                {"playerPositionIds":[1],"opponentPositionIds":[2],"shotTypeIds":[1],
                 "plannedRepetitions":3,"recoveryTimeSeconds":4,
                 "repetitionDurationSeconds":8,"preparationTimeSeconds":5}
                """;
    }
}
