package com.badminton.backend.service;

import com.badminton.backend.dto.request.CreatePracticeSessionRequest;
import com.badminton.backend.dto.response.PracticeSessionCreatedResponse;
import com.badminton.backend.dto.response.PracticeSessionDetailResponse;
import com.badminton.backend.dto.response.PracticeSessionHistoryItemResponse;
import com.badminton.backend.dto.response.PracticeSessionProgressResponse;
import com.badminton.backend.dto.response.SessionSequenceStepResponse;
import com.badminton.backend.entity.CourtPosition;
import com.badminton.backend.entity.ActiveTimerType;
import com.badminton.backend.entity.PracticePhase;
import com.badminton.backend.entity.PracticeSession;
import com.badminton.backend.entity.PositionPairShotRule;
import com.badminton.backend.entity.Profile;
import com.badminton.backend.entity.SessionPositionSelection;
import com.badminton.backend.entity.SessionPositionSelectionId;
import com.badminton.backend.entity.SessionSequenceStep;
import com.badminton.backend.entity.SessionShotSelection;
import com.badminton.backend.entity.SessionShotSelectionId;
import com.badminton.backend.entity.ShotType;
import com.badminton.backend.repository.CourtPositionRepository;
import com.badminton.backend.repository.PracticeSessionRepository;
import com.badminton.backend.repository.SessionPositionSelectionRepository;
import com.badminton.backend.repository.SessionSequenceStepRepository;
import com.badminton.backend.repository.SessionShotSelectionRepository;
import com.badminton.backend.repository.ShotTypeRepository;
import com.badminton.backend.security.CurrentProfileProvider;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class PracticeSessionServiceImpl implements PracticeSessionService {
    private final PracticeSessionRepository practiceSessionRepository;
    private final CourtPositionRepository courtPositionRepository;
    private final ShotTypeRepository shotTypeRepository;
    private final SessionPositionSelectionRepository sessionPositionSelectionRepository;
    private final SessionShotSelectionRepository sessionShotSelectionRepository;
    private final SessionSequenceStepRepository sessionSequenceStepRepository;
    private final PositionPairShotRuleService positionPairShotRuleService;
    private final CurrentProfileProvider currentProfileProvider;

    public PracticeSessionServiceImpl(
            PracticeSessionRepository practiceSessionRepository,
            CourtPositionRepository courtPositionRepository,
            ShotTypeRepository shotTypeRepository,
            SessionPositionSelectionRepository sessionPositionSelectionRepository,
            SessionShotSelectionRepository sessionShotSelectionRepository,
            SessionSequenceStepRepository sessionSequenceStepRepository,
            PositionPairShotRuleService positionPairShotRuleService,
            CurrentProfileProvider currentProfileProvider
    ) {
        this.practiceSessionRepository = practiceSessionRepository;
        this.courtPositionRepository = courtPositionRepository;
        this.shotTypeRepository = shotTypeRepository;
        this.sessionPositionSelectionRepository = sessionPositionSelectionRepository;
        this.sessionShotSelectionRepository = sessionShotSelectionRepository;
        this.sessionSequenceStepRepository = sessionSequenceStepRepository;
        this.positionPairShotRuleService = positionPairShotRuleService;
        this.currentProfileProvider = currentProfileProvider;
    }

    @Override
    @Transactional(readOnly = true)
    public PracticeSessionDetailResponse getSessionDetails(UUID userId, UUID sessionId) {
        PracticeSession practiceSession = findOwnedSession(userId, sessionId);
        return toDetailResponse(practiceSession);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PracticeSessionHistoryItemResponse> getSessionHistory(UUID userId, Pageable pageable) {
        UUID ownerId = requireAuthenticatedOwner(userId);
        if (pageable == null) {
            throw new IllegalArgumentException("pageable must not be null");
        }

        return practiceSessionRepository.findByUserIdOrderByCreatedAtDesc(ownerId, pageable)
                .map(this::toHistoryItemResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public PracticeSessionProgressResponse getSessionProgress(UUID userId, UUID sessionId) {
        PracticeSession practiceSession = findOwnedSession(userId, sessionId);
        List<SessionSequenceStep> sequenceSteps = sessionSequenceStepRepository
                .findBySessionIdOrderBySequenceNumberAsc(sessionId);

        return toProgressResponse(practiceSession, sequenceSteps);
    }

    @Override
    @Transactional
    public PracticeSessionProgressResponse completeCurrentRepetition(UUID userId, UUID sessionId) {
        throw new IllegalStateException("Use explicit MOVE, SHOT, return-centre, and recovery operations");
    }

    private PracticeSessionProgressResponse toProgressResponse(
            PracticeSession practiceSession,
            List<SessionSequenceStep> sequenceSteps
    ) {

        List<SessionSequenceStep> incompleteSteps = sequenceSteps.stream()
                .filter(step -> !Boolean.TRUE.equals(step.getCompleted()))
                .toList();

        SessionSequenceStep currentStep = incompleteSteps.isEmpty() ? null : incompleteSteps.getFirst();
        SessionSequenceStep nextStep = incompleteSteps.size() < 2 ? null : incompleteSteps.get(1);
        boolean sessionComplete = false;

        if (incompleteSteps.isEmpty()) {
            boolean sequenceMatchesPlan = practiceSession.getPlannedRepetitions() != null
                    && sequenceSteps.size() == practiceSession.getPlannedRepetitions();
            boolean repetitionsMatchPlan = practiceSession.getPlannedRepetitions() != null
                    && practiceSession.getCompletedRepetitions() != null
                    && practiceSession.getCompletedRepetitions().equals(practiceSession.getPlannedRepetitions());

            boolean finalRecoveryPending = "IN_PROGRESS".equals(practiceSession.getStatus())
                    && sequenceMatchesPlan
                    && repetitionsMatchPlan;
            if (!sequenceMatchesPlan || !repetitionsMatchPlan
                    || (!"COMPLETED".equals(practiceSession.getStatus()) && !finalRecoveryPending)) {
                throw new IllegalStateException(
                        "Practice session progress is inconsistent: no incomplete sequence steps exist, "
                                + "but session status, sequence count, or repetition count is not complete"
                );
            }
            sessionComplete = "COMPLETED".equals(practiceSession.getStatus());
        } else if ("COMPLETED".equals(practiceSession.getStatus())) {
            throw new IllegalStateException(
                    "Practice session progress is inconsistent: completed session has incomplete sequence steps"
            );
        }

        PracticeSessionProgressResponse response = new PracticeSessionProgressResponse();
        response.setSessionId(practiceSession.getId());
        response.setStatus(practiceSession.getStatus());
        response.setPlannedRepetitions(practiceSession.getPlannedRepetitions());
        response.setCompletedRepetitions(practiceSession.getCompletedRepetitions());
        response.setCurrentStep(currentStep == null ? null : toSequenceStepResponse(currentStep));
        response.setNextStep(nextStep == null ? null : toSequenceStepResponse(nextStep));
        response.setRecoveryTimeSeconds(practiceSession.getRecoveryTimeSeconds());
        response.setSessionComplete(sessionComplete);
        response.setCurrentPhase(practiceSession.getCurrentPhase() == null ? null : practiceSession.getCurrentPhase().name());
        response.setActiveTimerType(practiceSession.getActiveTimerType() == null ? null : practiceSession.getActiveTimerType().name());
        response.setActiveTimerRemainingMs(remainingMs(practiceSession));
        response.setActiveTimerStartedAt(practiceSession.getActiveTimerStartedAt());
        response.setActiveSequenceStepId(practiceSession.getActiveSequenceStepId());
        return response;
    }

    private PracticeSessionHistoryItemResponse toHistoryItemResponse(PracticeSession practiceSession) {
        PracticeSessionHistoryItemResponse response = new PracticeSessionHistoryItemResponse();
        response.setId(practiceSession.getId());
        response.setStatus(practiceSession.getStatus());
        response.setPlannedRepetitions(practiceSession.getPlannedRepetitions());
        response.setCompletedRepetitions(practiceSession.getCompletedRepetitions());
        response.setRecoveryTimeSeconds(practiceSession.getRecoveryTimeSeconds());
        response.setActualDurationSeconds(practiceSession.getActualDurationSeconds());
        response.setCreatedAt(practiceSession.getCreatedAt());
        response.setStartedAt(practiceSession.getStartedAt());
        response.setCompletedAt(practiceSession.getCompletedAt());
        return response;
    }

    @Override
    @Transactional
    public PracticeSessionCreatedResponse createPracticeSession(
            UUID userId,
            CreatePracticeSessionRequest request
    ) {
        Profile profile = currentProfileProvider.getCurrentProfile();
        requireRequestedOwner(userId, profile.getId());
        if (request == null) {
            throw new IllegalArgumentException("request must not be null");
        }

        List<Short> playerPositionIds = distinctNonEmptyIds(
                request.getPlayerPositionIds(), "playerPositionIds");
        List<Short> opponentPositionIds = distinctNonEmptyIds(
                request.getOpponentPositionIds(), "opponentPositionIds");
        List<Short> shotTypeIds = distinctNonEmptyIds(request.getShotTypeIds(), "shotTypeIds");

        Integer plannedRepetitions = request.getPlannedRepetitions();
        Integer recoveryTimeSeconds = request.getRecoveryTimeSeconds();
        if (plannedRepetitions == null || plannedRepetitions <= 0) {
            throw new IllegalArgumentException("plannedRepetitions must be greater than zero");
        }
        if (recoveryTimeSeconds == null || recoveryTimeSeconds < 0) {
            throw new IllegalArgumentException("recoveryTimeSeconds must be zero or greater");
        }
        Integer repetitionDurationSeconds = request.getRepetitionDurationSeconds();
        if (repetitionDurationSeconds == null || repetitionDurationSeconds <= 0) {
            throw new IllegalArgumentException("repetitionDurationSeconds must be greater than zero");
        }
        Integer preparationTimeSeconds = request.getPreparationTimeSeconds();
        if (preparationTimeSeconds == null || preparationTimeSeconds < 0) {
            throw new IllegalArgumentException("preparationTimeSeconds must be zero or greater");
        }

        LinkedHashSet<Short> allPositionIds = new LinkedHashSet<>(playerPositionIds);
        allPositionIds.addAll(opponentPositionIds);

        Map<Short, CourtPosition> courtPositionsById = new LinkedHashMap<>();
        for (CourtPosition courtPosition : courtPositionRepository.findAllById(allPositionIds)) {
            courtPositionsById.put(courtPosition.getId(), courtPosition);
        }
        requireAllIdsExist(playerPositionIds, courtPositionsById.keySet(), "player position");
        requireAllIdsExist(opponentPositionIds, courtPositionsById.keySet(), "opponent position");

        Map<Short, ShotType> shotTypesById = new LinkedHashMap<>();
        for (ShotType shotType : shotTypeRepository.findByIdInAndActiveTrue(shotTypeIds)) {
            shotTypesById.put(shotType.getId(), shotType);
        }
        requireAllIdsExist(shotTypeIds, shotTypesById.keySet(), "active shot type");

        Set<Short> selectedPlayerPositionIds = new LinkedHashSet<>(playerPositionIds);
        Set<Short> selectedOpponentPositionIds = new LinkedHashSet<>(opponentPositionIds);
        Set<Short> selectedShotTypeIds = new LinkedHashSet<>(shotTypeIds);
        Set<ValidCombination> seenCombinations = new LinkedHashSet<>();
        List<ValidCombination> validCombinations = new ArrayList<>();

        for (PositionPairShotRule rule : positionPairShotRuleService.getValidRulesForPositionPairs(
                playerPositionIds, opponentPositionIds)) {
            Short playerPositionId = rule.getPlayerPositionId();
            Short opponentPositionId = rule.getOpponentPositionId();
            Short shotTypeId = rule.getShotTypeId();

            if (selectedPlayerPositionIds.contains(playerPositionId)
                    && selectedOpponentPositionIds.contains(opponentPositionId)
                    && selectedShotTypeIds.contains(shotTypeId)) {
                ValidCombination combination = new ValidCombination(
                        playerPositionId, opponentPositionId, shotTypeId);
                if (seenCombinations.add(combination)) {
                    validCombinations.add(combination);
                }
            }
        }

        if (validCombinations.isEmpty()) {
            throw new IllegalArgumentException(
                    "No valid position-pair and shot-type combinations match the selected IDs");
        }

        Collections.shuffle(validCombinations);

        PracticeSession practiceSession = new PracticeSession();
        practiceSession.setId(UUID.randomUUID());
        practiceSession.setUserId(profile.getId());
        practiceSession.setProfile(profile);
        practiceSession.setStatus("CREATED");
        practiceSession.setRecoveryTimeSeconds(recoveryTimeSeconds);
        practiceSession.setRepetitionDurationSeconds(repetitionDurationSeconds);
        practiceSession.setPreparationTimeSeconds(preparationTimeSeconds);
        practiceSession.setPlannedRepetitions(plannedRepetitions);
        practiceSession.setCompletedRepetitions(0);
        practiceSession.setCreatedAt(OffsetDateTime.now());

        PracticeSession savedSession = practiceSessionRepository.save(practiceSession);

        List<SessionPositionSelection> positionSelections = new ArrayList<>(
                playerPositionIds.size() + opponentPositionIds.size());
        addPositionSelections(positionSelections, savedSession, playerPositionIds,
                "PLAYER", courtPositionsById);
        addPositionSelections(positionSelections, savedSession, opponentPositionIds,
                "OPPONENT", courtPositionsById);
        sessionPositionSelectionRepository.saveAll(positionSelections);

        List<SessionShotSelection> shotSelections = new ArrayList<>(shotTypeIds.size());
        for (Short shotTypeId : shotTypeIds) {
            SessionShotSelection selection = new SessionShotSelection();
            selection.setId(new SessionShotSelectionId(savedSession.getId(), shotTypeId));
            selection.setPracticeSession(savedSession);
            selection.setShotType(shotTypesById.get(shotTypeId));
            shotSelections.add(selection);
        }
        sessionShotSelectionRepository.saveAll(shotSelections);

        List<SessionSequenceStep> sequenceSteps = new ArrayList<>(plannedRepetitions);
        for (int index = 0; index < plannedRepetitions; index++) {
            ValidCombination combination = validCombinations.get(index % validCombinations.size());
            SessionSequenceStep step = new SessionSequenceStep();
            step.setId(UUID.randomUUID());
            step.setSessionId(savedSession.getId());
            step.setSequenceNumber(index + 1);
            step.setPlayerPositionId(combination.playerPositionId());
            step.setOpponentPositionId(combination.opponentPositionId());
            step.setShotTypeId(combination.shotTypeId());
            step.setCompleted(false);
            step.setReturnedToCenter(false);
            step.setCompletedAt(null);
            step.setPracticeSession(savedSession);
            step.setPlayerPosition(courtPositionsById.get(combination.playerPositionId()));
            step.setOpponentPosition(courtPositionsById.get(combination.opponentPositionId()));
            step.setShotType(shotTypesById.get(combination.shotTypeId()));
            sequenceSteps.add(step);
        }
        sessionSequenceStepRepository.saveAll(sequenceSteps);

        PracticeSessionCreatedResponse response = new PracticeSessionCreatedResponse();
        response.setId(savedSession.getId());
        response.setStatus(savedSession.getStatus());
        response.setPlannedRepetitions(savedSession.getPlannedRepetitions());
        response.setCompletedRepetitions(savedSession.getCompletedRepetitions());
        response.setRecoveryTimeSeconds(savedSession.getRecoveryTimeSeconds());
        response.setRepetitionDurationSeconds(savedSession.getRepetitionDurationSeconds());
        response.setPreparationTimeSeconds(savedSession.getPreparationTimeSeconds());
        response.setPlayerPositionIds(playerPositionIds);
        response.setOpponentPositionIds(opponentPositionIds);
        response.setShotTypeIds(shotTypeIds);
        response.setSequenceStepCount(sequenceSteps.size());
        response.setCreatedAt(savedSession.getCreatedAt());
        return response;
    }

    private List<Short> distinctNonEmptyIds(List<Short> ids, String fieldName) {
        if (ids == null || ids.isEmpty()) {
            throw new IllegalArgumentException(fieldName + " must not be null or empty");
        }

        LinkedHashSet<Short> distinctIds = new LinkedHashSet<>();
        for (Short id : ids) {
            if (id == null) {
                throw new IllegalArgumentException(fieldName + " must not contain null IDs");
            }
            distinctIds.add(id);
        }
        return new ArrayList<>(distinctIds);
    }

    private void requireAllIdsExist(List<Short> requestedIds, Set<Short> existingIds, String idType) {
        List<Short> missingIds = requestedIds.stream()
                .filter(id -> !existingIds.contains(id))
                .toList();
        if (!missingIds.isEmpty()) {
            throw new IllegalArgumentException("Unknown " + idType + " IDs: " + missingIds);
        }
    }

    private void addPositionSelections(
            List<SessionPositionSelection> selections,
            PracticeSession practiceSession,
            List<Short> positionIds,
            String courtSide,
            Map<Short, CourtPosition> courtPositionsById
    ) {
        for (Short positionId : positionIds) {
            SessionPositionSelection selection = new SessionPositionSelection();
            selection.setId(new SessionPositionSelectionId(
                    practiceSession.getId(), courtSide, positionId));
            selection.setPracticeSession(practiceSession);
            selection.setCourtPosition(courtPositionsById.get(positionId));
            selections.add(selection);
        }
    }

    private record ValidCombination(
            Short playerPositionId,
            Short opponentPositionId,
            Short shotTypeId
    ) {}

    @Override
    @Transactional
    public PracticeSessionDetailResponse startPracticeSession(UUID userId, UUID sessionId) {
        PracticeSession practiceSession = getLockedSession(userId, sessionId);

        if (!"CREATED".equals(practiceSession.getStatus())) {
            throw new IllegalStateException(
                    "Only CREATED practice sessions can be started; current status is "
                            + practiceSession.getStatus()
            );
        }

        practiceSession.setStatus("IN_PROGRESS");
        practiceSession.setStartedAt(OffsetDateTime.now());
        practiceSession.setCurrentPhase(PracticePhase.PREPARATION);
        startTimer(practiceSession, ActiveTimerType.PREPARATION,
                Math.multiplyExact(practiceSession.getPreparationTimeSeconds().longValue(), 1000L));
        PracticeSession savedSession = practiceSessionRepository.save(practiceSession);
        return toDetailResponse(savedSession);
    }

    @Override @Transactional
    public PracticeSessionDetailResponse completeMove(UUID userId, UUID sessionId) {
        PracticeSession s = getLockedSession(userId, sessionId);
        requireStatus(s, "IN_PROGRESS");
        requirePhase(s, PracticePhase.MOVE);
        requireActiveTimer(s, ActiveTimerType.REPETITION);
        SessionSequenceStep step = currentStep(s);
        validateSequenceProgress(s, step);
        if (Boolean.TRUE.equals(step.getCompleted()) || step.getShotCompletedAt() != null
                || Boolean.TRUE.equals(step.getReturnedToCenter()) || step.getReturnedToCentreAt() != null) {
            throw new IllegalStateException("The active repetition has already started or completed");
        }
        s.setCurrentPhase(PracticePhase.SHOT);
        return toDetailResponse(practiceSessionRepository.save(s));
    }

    @Override @Transactional
    public PracticeSessionDetailResponse completePreparation(UUID userId, UUID sessionId) {
        PracticeSession s = getLockedSession(userId, sessionId);
        requireStatus(s, "IN_PROGRESS"); requirePhase(s, PracticePhase.PREPARATION);
        requireActiveTimer(s, ActiveTimerType.PREPARATION); ensureTimerExpired(s);
        SessionSequenceStep step = sessionSequenceStepRepository.findFirstBySessionIdAndCompletedFalseOrderBySequenceNumberAsc(s.getId()).orElseThrow();
        s.setActiveSequenceStepId(step.getId()); s.setCurrentPhase(PracticePhase.MOVE);
        startTimer(s, ActiveTimerType.REPETITION, Math.multiplyExact(s.getRepetitionDurationSeconds().longValue(), 1000L));
        return toDetailResponse(practiceSessionRepository.save(s));
    }

    @Override @Transactional
    public PracticeSessionDetailResponse completeShot(UUID userId, UUID sessionId) {
        PracticeSession s = getLockedSession(userId, sessionId);
        requireStatus(s, "IN_PROGRESS"); requirePhase(s, PracticePhase.SHOT);
        requireActiveTimer(s, ActiveTimerType.REPETITION);
        SessionSequenceStep step = currentStep(s);
        validateSequenceProgress(s, step);
        if (Boolean.TRUE.equals(step.getCompleted()) || step.getShotCompletedAt() != null
                || Boolean.TRUE.equals(step.getReturnedToCenter()) || step.getReturnedToCentreAt() != null) {
            throw new IllegalStateException("The active repetition shot is already complete");
        }

        step.setShotCompletedAt(OffsetDateTime.now());
        sessionSequenceStepRepository.save(step);
        s.setCurrentPhase(PracticePhase.RETURN_CENTRE);
        clearTimer(s);
        return toDetailResponse(practiceSessionRepository.save(s));
    }

    @Override @Transactional
    public PracticeSessionDetailResponse confirmReturnCentre(UUID userId, UUID sessionId) {
        PracticeSession s = getLockedSession(userId, sessionId);
        requireStatus(s, "IN_PROGRESS"); requirePhase(s, PracticePhase.RETURN_CENTRE);
        requireNoActiveTimer(s);
        SessionSequenceStep step = currentStep(s);
        validateSequenceProgress(s, step);
        if (Boolean.TRUE.equals(step.getCompleted()) || step.getShotCompletedAt() == null
                || Boolean.TRUE.equals(step.getReturnedToCenter()) || step.getReturnedToCentreAt() != null) {
            throw new IllegalStateException("Shot must be complete and return must not already be recorded");
        }
        OffsetDateTime returnedToCentreAt = OffsetDateTime.now();
        step.setReturnedToCenter(true);
        step.setReturnedToCentreAt(returnedToCentreAt);
        sessionSequenceStepRepository.save(step);
        s.setCurrentPhase(PracticePhase.RECOVERY);
        startTimer(s, ActiveTimerType.RECOVERY, Math.multiplyExact(s.getRecoveryTimeSeconds().longValue(), 1000L));
        return toDetailResponse(practiceSessionRepository.save(s));
    }

    @Override @Transactional
    public PracticeSessionDetailResponse startRecovery(UUID userId, UUID sessionId) {
        PracticeSession s = getLockedSession(userId, sessionId); requireStatus(s,"IN_PROGRESS"); requirePhase(s,PracticePhase.RECOVERY);
        if (s.getActiveTimerType() != ActiveTimerType.RECOVERY || s.getActiveTimerRemainingMs() == null) {
            throw new IllegalStateException("Recovery timer state is missing");
        }
        if (s.getActiveTimerStartedAt() != null) throw new IllegalStateException("Recovery timer already started");
        SessionSequenceStep step = currentStep(s);
        validateSequenceProgress(s, step);
        requireReturnCentreComplete(step);
        s.setActiveTimerStartedAt(OffsetDateTime.now()); return toDetailResponse(practiceSessionRepository.save(s));
    }

    @Override @Transactional
    public PracticeSessionDetailResponse completeRecovery(UUID userId, UUID sessionId) {
        PracticeSession s = getLockedSession(userId, sessionId); requireStatus(s,"IN_PROGRESS"); requirePhase(s,PracticePhase.RECOVERY);
        requireActiveTimer(s, ActiveTimerType.RECOVERY); ensureTimerExpired(s);
        if (s.getActiveSequenceStepId() == null) throw new IllegalStateException("Recovery lifecycle has no active step");
        SessionSequenceStep step = sessionSequenceStepRepository.findByIdAndSessionId(s.getActiveSequenceStepId(), s.getId())
                .orElseThrow(() -> new IllegalStateException("Active step does not belong to this session"));
        List<SessionSequenceStep> orderedSteps = validateSequenceProgress(s, step);
        if (Boolean.TRUE.equals(step.getCompleted()))
            throw new IllegalStateException("Active step is already complete");
        requireReturnCentreComplete(step);

        OffsetDateTime completedAt = OffsetDateTime.now();
        step.setCompleted(true);
        step.setCompletedAt(completedAt);
        sessionSequenceStepRepository.save(step);
        s.setCompletedRepetitions(s.getCompletedRepetitions() + 1);
        clearTimer(s);
        if (s.getCompletedRepetitions().equals(s.getPlannedRepetitions())) {
            markSessionCompleted(s, completedAt);
        }
        else {
            SessionSequenceStep nextStep = orderedSteps.get(s.getCompletedRepetitions());
            s.setCurrentPhase(PracticePhase.MOVE);
            s.setActiveSequenceStepId(nextStep.getId());
            startTimer(s, ActiveTimerType.REPETITION,
                    Math.multiplyExact(s.getRepetitionDurationSeconds().longValue(), 1000L));
        }
        return toDetailResponse(practiceSessionRepository.save(s));
    }

    @Override @Transactional
    public PracticeSessionDetailResponse terminateSessionEarly(UUID userId, UUID sessionId, String reason) {
        PracticeSession s=getLockedSession(userId,sessionId);
        if (!List.of("CREATED","IN_PROGRESS","PAUSED").contains(s.getStatus())) throw new IllegalStateException("Session is terminal");
        if (reason == null || reason.isBlank()) throw new IllegalArgumentException("Termination reason is required");
        s.setStatus("ABANDONED"); s.setTerminationReason(reason.trim()); clearTimer(s);
        return toDetailResponse(practiceSessionRepository.save(s));
    }

    private void requirePhase(PracticeSession s, PracticePhase phase) { if (s.getCurrentPhase()!=phase) throw new IllegalStateException("Expected phase " + phase + " but was " + s.getCurrentPhase()); }

    private List<SessionSequenceStep> validateSequenceProgress(PracticeSession session, SessionSequenceStep activeStep) {
        Integer plannedRepetitions = session.getPlannedRepetitions();
        Integer completedRepetitions = session.getCompletedRepetitions();
        if (plannedRepetitions == null || plannedRepetitions < 1 || completedRepetitions == null
                || completedRepetitions < 0 || completedRepetitions >= plannedRepetitions) {
            throw new IllegalStateException("Session repetition counters are inconsistent");
        }

        List<SessionSequenceStep> orderedSteps = sessionSequenceStepRepository
                .findBySessionIdOrderBySequenceNumberAsc(session.getId());
        if (orderedSteps.size() != plannedRepetitions) {
            throw new IllegalStateException("Session sequence does not match its planned repetition count");
        }

        int activeIndex = -1;
        for (int index = 0; index < orderedSteps.size(); index++) {
            SessionSequenceStep candidate = orderedSteps.get(index);
            if (activeStep.getId().equals(candidate.getId())) {
                activeIndex = index;
                break;
            }
        }
        if (activeIndex < 0 || activeIndex != completedRepetitions) {
            throw new IllegalStateException("Active sequence step does not match the current repetition");
        }
        for (int index = 0; index < orderedSteps.size(); index++) {
            boolean completed = Boolean.TRUE.equals(orderedSteps.get(index).getCompleted());
            if ((index < completedRepetitions && !completed)
                    || (index >= completedRepetitions && completed)) {
                throw new IllegalStateException("Session sequence completion flags do not match its repetition counter");
            }
        }
        return orderedSteps;
    }

    private void requireReturnCentreComplete(SessionSequenceStep step) {
        OffsetDateTime shotCompletedAt = step.getShotCompletedAt();
        OffsetDateTime returnedToCentreAt = step.getReturnedToCentreAt();
        if (shotCompletedAt == null || !Boolean.TRUE.equals(step.getReturnedToCenter())
                || returnedToCentreAt == null || returnedToCentreAt.isBefore(shotCompletedAt)) {
            throw new IllegalStateException("Active step has not completed the return-to-centre phase");
        }
    }

    private void requireNoActiveTimer(PracticeSession session) {
        if (session.getActiveTimerType() != null || session.getActiveTimerStartedAt() != null
                || session.getActiveTimerRemainingMs() != null) {
            throw new IllegalStateException("Return-to-centre phase must not have an active timer");
        }
    }

    private void markSessionCompleted(PracticeSession session, OffsetDateTime completedAt) {
        session.setStatus("COMPLETED");
        session.setCompletedAt(completedAt);
        clearTimer(session);

        if (session.getStartedAt() != null) {
            long elapsedSeconds = Duration.between(session.getStartedAt(), completedAt).getSeconds();
            int pausedSeconds = session.getTotalPausedSeconds() == null ? 0 : session.getTotalPausedSeconds();
            session.setActualDurationSeconds(Math.toIntExact(Math.max(0L, elapsedSeconds - pausedSeconds)));
        }
    }

    private SessionSequenceStep currentStep(PracticeSession s) {
        if (s.getActiveSequenceStepId()==null) {
            throw new IllegalStateException("Lifecycle state is missing its active sequence step");
        }
        return sessionSequenceStepRepository.findByIdAndSessionId(s.getActiveSequenceStepId(),s.getId())
                .orElseThrow(() -> new IllegalStateException("Active sequence step does not belong to this session"));
    }
    private void startTimer(PracticeSession s, ActiveTimerType type, long ms) { s.setActiveTimerType(type); s.setActiveTimerRemainingMs(ms); s.setActiveTimerStartedAt(OffsetDateTime.now()); }
    private void requireActiveTimer(PracticeSession s, ActiveTimerType type) {
        if (s.getActiveTimerType() != type || s.getActiveTimerStartedAt() == null || s.getActiveTimerRemainingMs() == null)
            throw new IllegalStateException("Expected running " + type + " timer");
    }
    private void freezeTimer(PracticeSession s) {
        if (s.getActiveTimerType() != null && s.getActiveTimerStartedAt() != null) {
            s.setActiveTimerRemainingMs(Math.max(0L, s.getActiveTimerRemainingMs()
                    - Duration.between(s.getActiveTimerStartedAt(), OffsetDateTime.now()).toMillis()));
            s.setActiveTimerStartedAt(null);
        }
    }
    private void clearTimer(PracticeSession s) { s.setActiveTimerType(null); s.setActiveTimerStartedAt(null); s.setActiveTimerRemainingMs(null); }
    private void ensureTimerExpired(PracticeSession s) {
        if (s.getActiveTimerStartedAt()==null || s.getActiveTimerRemainingMs()==null) throw new IllegalStateException("Timer is not running");
        long remain=s.getActiveTimerRemainingMs()-Duration.between(s.getActiveTimerStartedAt(),OffsetDateTime.now()).toMillis();
        if (remain>0) throw new IllegalStateException("Timer has not expired");
    }

    @Override
    @Transactional
    public PracticeSessionDetailResponse pauseSession(UUID userId, UUID sessionId) {
        PracticeSession practiceSession = getLockedSession(userId, sessionId);
        requireStatus(practiceSession, "IN_PROGRESS");

        practiceSession.setStatus("PAUSED");
        practiceSession.setPausedAt(OffsetDateTime.now());
        freezeTimer(practiceSession);
        PracticeSession savedSession = practiceSessionRepository.save(practiceSession);
        return toDetailResponse(savedSession);
    }

    @Override
    @Transactional
    public PracticeSessionDetailResponse resumeSession(UUID userId, UUID sessionId) {
        PracticeSession practiceSession = getLockedSession(userId, sessionId);
        requireStatus(practiceSession, "PAUSED");

        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime pausedAt = practiceSession.getPausedAt();
        if (pausedAt == null) {
            throw new IllegalStateException("Paused session has no pausedAt timestamp");
        }

        addPausedSeconds(practiceSession, pausedAt, now);
        practiceSession.setPausedAt(null);
        practiceSession.setStatus("IN_PROGRESS");
        if (practiceSession.getActiveTimerType() != null) practiceSession.setActiveTimerStartedAt(now);
        PracticeSession savedSession = practiceSessionRepository.save(practiceSession);
        return toDetailResponse(savedSession);
    }

    @Override
    @Transactional
    public PracticeSessionDetailResponse completeSession(UUID userId, UUID sessionId) {
        throw new IllegalStateException("Normal completion occurs only when the final recovery finishes");
    }

    @Override
    @Transactional
    public PracticeSessionDetailResponse abandonSession(UUID userId, UUID sessionId) {
        throw new IllegalArgumentException("A caller-provided termination reason is required");
    }

    @Override @Transactional
    public PracticeSessionDetailResponse abandonSession(UUID userId, UUID sessionId, String reason) {
        return terminateSessionEarly(userId, sessionId, reason);
    }

    private PracticeSession findOwnedSession(UUID userId, UUID sessionId) {
        validateOwnershipIds(userId, sessionId);
        return practiceSessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new java.util.NoSuchElementException(
                        "Practice session not found for the specified user"));
    }

    private PracticeSession getLockedSession(UUID userId, UUID sessionId) {
        validateOwnershipIds(userId, sessionId);
        return practiceSessionRepository.findByIdAndUserIdForUpdate(sessionId, userId)
                .orElseThrow(() -> new java.util.NoSuchElementException(
                        "Practice session not found for the specified user"));
    }

    private void validateOwnershipIds(UUID userId, UUID sessionId) {
        requireAuthenticatedOwner(userId);
        if (sessionId == null) {
            throw new IllegalArgumentException("sessionId must not be null");
        }
    }

    private UUID requireAuthenticatedOwner(UUID requestedUserId) {
        UUID authenticatedProfileId = currentProfileProvider.getCurrentProfileId();
        requireRequestedOwner(requestedUserId, authenticatedProfileId);
        return authenticatedProfileId;
    }

    private void requireRequestedOwner(UUID requestedUserId, UUID authenticatedProfileId) {
        if (requestedUserId == null || !authenticatedProfileId.equals(requestedUserId)) {
            throw new AccessDeniedException("Requested user does not match the authenticated user");
        }
    }

    private PracticeSessionDetailResponse toDetailResponse(PracticeSession practiceSession) {
        List<Short> playerPositionIds = new ArrayList<>();
        List<Short> opponentPositionIds = new ArrayList<>();
        for (SessionPositionSelection selection :
                sessionPositionSelectionRepository.findById_SessionId(practiceSession.getId())) {
            if ("PLAYER".equals(selection.getId().getCourtSide())) {
                playerPositionIds.add(selection.getId().getPositionId());
            } else if ("OPPONENT".equals(selection.getId().getCourtSide())) {
                opponentPositionIds.add(selection.getId().getPositionId());
            }
        }

        List<Short> shotTypeIds = sessionShotSelectionRepository
                .findById_SessionId(practiceSession.getId()).stream()
                .map(selection -> selection.getId().getShotTypeId())
                .toList();

        List<SessionSequenceStepResponse> sequenceSteps = sessionSequenceStepRepository
                .findBySessionIdOrderBySequenceNumberAsc(practiceSession.getId()).stream()
                .map(this::toSequenceStepResponse)
                .toList();

        PracticeSessionDetailResponse response = new PracticeSessionDetailResponse();
        response.setId(practiceSession.getId());
        response.setStatus(practiceSession.getStatus());
        response.setPlannedRepetitions(practiceSession.getPlannedRepetitions());
        response.setCompletedRepetitions(practiceSession.getCompletedRepetitions());
        response.setRecoveryTimeSeconds(practiceSession.getRecoveryTimeSeconds());
        response.setRepetitionDurationSeconds(
                practiceSession.getRepetitionDurationSeconds()
        );
        response.setPreparationTimeSeconds(
                practiceSession.getPreparationTimeSeconds()
        );
        response.setActualDurationSeconds(practiceSession.getActualDurationSeconds());
        response.setTotalPausedSeconds(practiceSession.getTotalPausedSeconds());
        response.setCreatedAt(practiceSession.getCreatedAt());
        response.setStartedAt(practiceSession.getStartedAt());
        response.setPausedAt(practiceSession.getPausedAt());
        response.setCompletedAt(practiceSession.getCompletedAt());
        response.setPlayerPositionIds(playerPositionIds);
        response.setOpponentPositionIds(opponentPositionIds);
        response.setShotTypeIds(shotTypeIds);
        response.setSequenceSteps(sequenceSteps);
        response.setCurrentPhase(practiceSession.getCurrentPhase() == null ? null : practiceSession.getCurrentPhase().name());
        response.setActiveTimerType(practiceSession.getActiveTimerType() == null ? null : practiceSession.getActiveTimerType().name());
        response.setActiveTimerRemainingMs(remainingMs(practiceSession));
        response.setActiveTimerStartedAt(practiceSession.getActiveTimerStartedAt());
        response.setActiveSequenceStepId(practiceSession.getActiveSequenceStepId());
        response.setTerminationReason(practiceSession.getTerminationReason());
        return response;
    }

    private Long remainingMs(PracticeSession session) {
        if (session.getActiveTimerRemainingMs() == null) return null;
        if (session.getActiveTimerStartedAt() == null) return session.getActiveTimerRemainingMs();
        return Math.max(0L, session.getActiveTimerRemainingMs() - Duration.between(session.getActiveTimerStartedAt(), OffsetDateTime.now()).toMillis());
    }

    private SessionSequenceStepResponse toSequenceStepResponse(SessionSequenceStep step) {
        SessionSequenceStepResponse response = new SessionSequenceStepResponse();
        response.setId(step.getId());
        response.setSequenceNumber(step.getSequenceNumber());
        response.setPlayerPositionId(step.getPlayerPositionId());
        response.setOpponentPositionId(step.getOpponentPositionId());
        response.setShotTypeId(step.getShotTypeId());
        response.setCompleted(step.getCompleted());
        response.setReturnedToCenter(step.getReturnedToCenter());
        response.setCompletedAt(step.getCompletedAt());
        return response;
    }

    private void requireStatus(PracticeSession practiceSession, String expectedStatus) {
        if (!expectedStatus.equals(practiceSession.getStatus())) {
            throw new IllegalStateException(
                    "Expected practice session status " + expectedStatus
                            + " but was " + practiceSession.getStatus()
            );
        }
    }

    private void addPausedSeconds(PracticeSession practiceSession, OffsetDateTime pausedAt, OffsetDateTime endedAt) {
        long elapsedSeconds = Math.max(0L, Duration.between(pausedAt, endedAt).getSeconds());
        int currentTotal = practiceSession.getTotalPausedSeconds() == null
                ? 0
                : practiceSession.getTotalPausedSeconds();
        practiceSession.setTotalPausedSeconds(Math.toIntExact(Math.addExact(currentTotal, elapsedSeconds)));
    }
}
