package com.badminton.backend.service;

import com.badminton.backend.entity.PracticeSession;
import com.badminton.backend.entity.PracticePhase;
import com.badminton.backend.entity.ActiveTimerType;
import com.badminton.backend.entity.SessionSequenceStep;
import com.badminton.backend.repository.*;
import com.badminton.backend.security.CurrentProfileProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import java.util.UUID;
import java.time.OffsetDateTime;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PracticeSessionLifecycleTest {
    PracticeSessionRepository sessions = mock(PracticeSessionRepository.class);
    SessionSequenceStepRepository steps = mock(SessionSequenceStepRepository.class);
    SessionPositionSelectionRepository positions = mock(SessionPositionSelectionRepository.class);
    SessionShotSelectionRepository shots = mock(SessionShotSelectionRepository.class);
    PracticeSessionServiceImpl service;
    CurrentProfileProvider currentProfileProvider = mock(CurrentProfileProvider.class);
    UUID user = UUID.randomUUID(), sessionId = UUID.randomUUID();

    @BeforeEach void setup() {
        service = new PracticeSessionServiceImpl(sessions, mock(CourtPositionRepository.class), mock(ShotTypeRepository.class),
                positions, shots, steps,
                mock(PositionPairShotRuleService.class), currentProfileProvider);
        when(currentProfileProvider.getCurrentProfileId()).thenReturn(user);
    }

    @Test void directCompletionIsRejected() {
        assertThrows(IllegalStateException.class, () -> service.completeSession(user, sessionId));
        assertThrows(IllegalStateException.class, () -> service.completeCurrentRepetition(user, sessionId));
    }

    @Test void callerCannotSubstituteAnotherUserIdForSessionReadOrLifecycle() {
        UUID otherUser = UUID.randomUUID();

        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> service.getSessionDetails(otherUser, sessionId));
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> service.completeMove(otherUser, sessionId));
        verify(sessions, never()).findByIdAndUserId(sessionId, otherUser);
        verify(sessions, never()).findByIdAndUserIdForUpdate(sessionId, otherUser);
    }

    @Test void sessionHistoryUsesAuthenticatedOwner() {
        var pageable = org.springframework.data.domain.PageRequest.of(0, 10);
        when(sessions.findByUserIdOrderByCreatedAtDesc(user, pageable))
                .thenReturn(org.springframework.data.domain.Page.empty(pageable));

        service.getSessionHistory(user, pageable);

        verify(sessions).findByUserIdOrderByCreatedAtDesc(user, pageable);
    }

    @Test void earlyTerminationRequiresReasonAndPersistsAbandoned() {
        PracticeSession s = new PracticeSession(); s.setId(sessionId); s.setUserId(user); s.setStatus("CREATED");
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(sessions.save(any(PracticeSession.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of());
        assertThrows(IllegalArgumentException.class, () -> service.terminateSessionEarly(user, sessionId, " "));
        var response = service.terminateSessionEarly(user, sessionId, "user stopped");
        assertEquals("ABANDONED", response.getStatus());
        assertEquals("user stopped", response.getTerminationReason());
        verify(sessions).save(argThat(saved -> "ABANDONED".equals(saved.getStatus())
                && "user stopped".equals(saved.getTerminationReason())));
        assertThrows(IllegalStateException.class, () -> service.terminateSessionEarly(user, sessionId, "again"));
        assertThrows(IllegalArgumentException.class, () -> service.abandonSession(user, sessionId));
    }

    @Test void terminationRejectsNullReason() {
        PracticeSession s = session("CREATED", null);
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        assertThrows(IllegalArgumentException.class, () -> service.terminateSessionEarly(user,sessionId,null));
    }

    @Test void recoveryRejectsNullActiveStepWithoutRepair() {
        PracticeSession s = session("IN_PROGRESS", PracticePhase.RECOVERY);
        s.setActiveTimerType(ActiveTimerType.RECOVERY); s.setActiveTimerRemainingMs(0L);
        s.setActiveTimerStartedAt(java.time.OffsetDateTime.now().minusSeconds(1));
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        assertThrows(IllegalStateException.class, () -> service.completeRecovery(user,sessionId));
        verify(steps, never()).findFirstBySessionIdAndCompletedFalseOrderBySequenceNumberAsc(any());
    }

    @Test void finalRecoveryCompletesOnceAndDuplicateIsRejected() {
        UUID stepId = UUID.randomUUID();
        PracticeSession s = session("IN_PROGRESS", PracticePhase.RECOVERY);
        s.setActiveSequenceStepId(stepId); s.setActiveTimerType(ActiveTimerType.RECOVERY);
        s.setActiveTimerRemainingMs(0L); s.setActiveTimerStartedAt(java.time.OffsetDateTime.now().minusSeconds(1));
        s.setCompletedRepetitions(0); s.setPlannedRepetitions(1);
        SessionSequenceStep step = new SessionSequenceStep(); step.setId(stepId); step.setSessionId(sessionId);
        step.setCompleted(false); step.setReturnedToCenter(true); step.setReturnedToCentreAt(java.time.OffsetDateTime.now().minusSeconds(2));
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(steps.findByIdAndSessionId(stepId,sessionId)).thenReturn(Optional.of(step));
        when(sessions.save(any())).thenAnswer(i -> i.getArgument(0));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(step));
        var result = service.completeRecovery(user,sessionId);
        assertEquals("COMPLETED", result.getStatus());
        assertEquals(1, s.getCompletedRepetitions());
        assertThrows(IllegalStateException.class, () -> service.completeRecovery(user,sessionId));
        assertEquals(1, s.getCompletedRepetitions());
    }

    @Test void pausedSessionCannotBeCompletedNormally() {
        assertThrows(IllegalStateException.class, () -> service.completeSession(user, sessionId));
    }

    @Test void preparationExpirySelectsFirstUnfinishedStepAndStartsRepetitionTimer() {
        PracticeSession s = session("IN_PROGRESS", PracticePhase.PREPARATION);
        s.setActiveTimerType(ActiveTimerType.PREPARATION); s.setActiveTimerRemainingMs(0L);
        s.setActiveTimerStartedAt(java.time.OffsetDateTime.now().minusSeconds(1)); s.setRepetitionDurationSeconds(30);
        SessionSequenceStep first = new SessionSequenceStep(); first.setId(UUID.randomUUID()); first.setSessionId(sessionId); first.setCompleted(false);
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(steps.findFirstBySessionIdAndCompletedFalseOrderBySequenceNumberAsc(sessionId)).thenReturn(Optional.of(first));
        when(sessions.save(any())).thenAnswer(i -> i.getArgument(0));
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(first));
        var result = service.completePreparation(user,sessionId);
        assertEquals(PracticePhase.MOVE.name(), result.getCurrentPhase());
        assertEquals(ActiveTimerType.REPETITION.name(), result.getActiveTimerType());
        assertEquals(first.getId(), result.getActiveSequenceStepId());
        assertEquals(30_000L, result.getActiveTimerRemainingMs());
    }

    @Test void duplicatePreparationExpiryIsRejected() {
        PracticeSession s = session("IN_PROGRESS", PracticePhase.MOVE);
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        assertThrows(IllegalStateException.class, () -> service.completePreparation(user,sessionId));
    }

    @Test void moveToShotPreservesTimerAndInvalidPhaseIsRejected() {
        PracticeSession s = session("IN_PROGRESS", PracticePhase.MOVE); UUID stepId=UUID.randomUUID();
        OffsetDateTime anchor=OffsetDateTime.now(); s.setActiveSequenceStepId(stepId); s.setActiveTimerType(ActiveTimerType.REPETITION);
        s.setActiveTimerRemainingMs(20_000L); s.setActiveTimerStartedAt(anchor);
        SessionSequenceStep step=new SessionSequenceStep(); step.setId(stepId); step.setSessionId(sessionId);
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(steps.findByIdAndSessionId(stepId,sessionId)).thenReturn(Optional.of(step));
        when(sessions.save(any())).thenAnswer(i->i.getArgument(0));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of()); when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(step));
        var response=service.completeMove(user,sessionId);
        assertEquals(PracticePhase.SHOT.name(),response.getCurrentPhase()); assertEquals(ActiveTimerType.REPETITION.name(),response.getActiveTimerType());
        assertEquals(anchor,response.getActiveTimerStartedAt()); assertEquals(20_000L,s.getActiveTimerRemainingMs());
        assertThrows(IllegalStateException.class,()->service.completeMove(user,sessionId));
    }

    @Test void shotTransitionsToReturnCentreWithoutRestartingRepetitionTimer() {
        UUID stepId=UUID.randomUUID(); OffsetDateTime timerStart=OffsetDateTime.parse("2026-01-01T10:00:00Z");
        PracticeSession s=session("IN_PROGRESS",PracticePhase.SHOT); s.setActiveSequenceStepId(stepId);
        s.setActiveTimerType(ActiveTimerType.REPETITION); s.setActiveTimerRemainingMs(15_000L); s.setActiveTimerStartedAt(timerStart);
        SessionSequenceStep step=new SessionSequenceStep(); step.setId(stepId); step.setSessionId(sessionId); step.setCompleted(false);
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(steps.findByIdAndSessionId(stepId,sessionId)).thenReturn(Optional.of(step));
        when(steps.save(any())).thenAnswer(i->i.getArgument(0)); when(sessions.save(any())).thenAnswer(i->i.getArgument(0));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of()); when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(step));
        var response=service.completeShot(user,sessionId);
        assertEquals(PracticePhase.RETURN_CENTRE.name(),response.getCurrentPhase());
        assertNull(s.getActiveTimerType()); assertNull(s.getActiveTimerStartedAt());
        assertNotNull(step.getShotCompletedAt());
    }

    @Test void returnCentreStartsRecoveryAndDuplicateConfirmationIsRejected() {
        UUID stepId=UUID.randomUUID(); PracticeSession s=session("IN_PROGRESS",PracticePhase.RETURN_CENTRE);
        s.setActiveSequenceStepId(stepId); s.setRecoveryTimeSeconds(12);
        SessionSequenceStep step=new SessionSequenceStep(); step.setId(stepId); step.setSessionId(sessionId); step.setCompleted(false);
        step.setShotCompletedAt(OffsetDateTime.parse("2026-01-01T10:00:00Z"));
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(steps.findByIdAndSessionId(stepId,sessionId)).thenReturn(Optional.of(step));
        when(steps.save(any())).thenAnswer(i->i.getArgument(0)); when(sessions.save(any())).thenAnswer(i->i.getArgument(0));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of()); when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(step));
        var response=service.confirmReturnCentre(user,sessionId);
        assertEquals(PracticePhase.RECOVERY.name(),response.getCurrentPhase());
        assertEquals(ActiveTimerType.RECOVERY.name(),response.getActiveTimerType());
        assertEquals(12_000L,response.getActiveTimerRemainingMs());
        assertTrue(step.getReturnedToCenter()); assertNotNull(step.getReturnedToCentreAt());
        assertThrows(IllegalStateException.class,()->service.confirmReturnCentre(user,sessionId));
    }

    @Test void nonFinalRecoveryActivatesNextRepetitionWithoutCompletingSession() {
        UUID firstId=UUID.randomUUID(), nextId=UUID.randomUUID(); OffsetDateTime expired=OffsetDateTime.parse("2026-01-01T10:00:00Z");
        PracticeSession s=session("IN_PROGRESS",PracticePhase.RECOVERY); s.setActiveSequenceStepId(firstId);
        s.setActiveTimerType(ActiveTimerType.RECOVERY); s.setActiveTimerRemainingMs(0L); s.setActiveTimerStartedAt(expired);
        s.setCompletedRepetitions(0); s.setPlannedRepetitions(2); s.setRepetitionDurationSeconds(25);
        SessionSequenceStep first=new SessionSequenceStep(); first.setId(firstId); first.setSessionId(sessionId); first.setCompleted(false);
        first.setReturnedToCenter(true); first.setReturnedToCentreAt(expired.minusSeconds(1));
        SessionSequenceStep next=new SessionSequenceStep(); next.setId(nextId); next.setSessionId(sessionId); next.setSequenceNumber(2); next.setCompleted(false);
        when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        when(steps.findByIdAndSessionId(firstId,sessionId)).thenReturn(Optional.of(first));
        when(steps.findFirstBySessionIdAndCompletedFalseOrderBySequenceNumberAsc(sessionId)).thenReturn(Optional.of(next));
        when(steps.findByIdAndSessionId(nextId,sessionId)).thenReturn(Optional.of(next));
        when(steps.save(any())).thenAnswer(i->i.getArgument(0)); when(sessions.save(any())).thenAnswer(i->i.getArgument(0));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of()); when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(first,next));
        var response=service.completeRecovery(user,sessionId);
        assertEquals(1,s.getCompletedRepetitions()); assertEquals("IN_PROGRESS",s.getStatus());
        assertEquals(nextId,s.getActiveSequenceStepId()); assertEquals(PracticePhase.MOVE,s.getCurrentPhase());
        assertEquals(ActiveTimerType.REPETITION,s.getActiveTimerType()); assertEquals(25_000L,s.getActiveTimerRemainingMs());
        assertEquals("IN_PROGRESS",response.getStatus());
    }

    @Test void pausedSessionCannotAdvance() {
        PracticeSession s=session("PAUSED",PracticePhase.MOVE); when(sessions.findByIdAndUserIdForUpdate(sessionId,user)).thenReturn(Optional.of(s));
        assertThrows(IllegalStateException.class,()->service.completeMove(user,sessionId));
    }

    @Test void detailAndProgressMapLifecycleFields() {
        PracticeSession s=session("PAUSED",PracticePhase.RECOVERY); UUID stepId=UUID.randomUUID(); s.setActiveSequenceStepId(stepId);
        s.setActiveTimerType(ActiveTimerType.RECOVERY); s.setActiveTimerRemainingMs(1234L); s.setTerminationReason("stopped");
        s.setPlannedRepetitions(1); s.setCompletedRepetitions(0);
        when(sessions.findByIdAndUserId(sessionId,user)).thenReturn(Optional.of(s));
        when(positions.findById_SessionId(sessionId)).thenReturn(java.util.List.of()); when(shots.findById_SessionId(sessionId)).thenReturn(java.util.List.of());
        SessionSequenceStep active=new SessionSequenceStep(); active.setId(stepId); active.setSessionId(sessionId); active.setCompleted(false);
        when(steps.findBySessionIdOrderBySequenceNumberAsc(sessionId)).thenReturn(java.util.List.of(active));
        var detail=service.getSessionDetails(user,sessionId);
        assertEquals("PAUSED",detail.getStatus()); assertEquals("RECOVERY",detail.getCurrentPhase());
        assertEquals("RECOVERY",detail.getActiveTimerType()); assertEquals(1234L,detail.getActiveTimerRemainingMs());
        assertEquals(stepId,detail.getActiveSequenceStepId()); assertEquals("stopped",detail.getTerminationReason());
        var progress=service.getSessionProgress(user,sessionId);
        assertEquals("PAUSED",progress.getStatus()); assertEquals("RECOVERY",progress.getCurrentPhase());
        assertEquals("RECOVERY",progress.getActiveTimerType()); assertEquals(1234L,progress.getActiveTimerRemainingMs());
        assertEquals(stepId,progress.getActiveSequenceStepId());
    }

    private PracticeSession session(String status, PracticePhase phase) {
        PracticeSession s = new PracticeSession(); s.setId(sessionId); s.setUserId(user); s.setStatus(status); s.setCurrentPhase(phase); return s;
    }
}
