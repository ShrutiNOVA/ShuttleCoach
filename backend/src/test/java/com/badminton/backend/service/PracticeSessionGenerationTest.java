package com.badminton.backend.service;

import com.badminton.backend.dto.request.CreatePracticeSessionRequest;
import com.badminton.backend.entity.CourtPosition;
import com.badminton.backend.entity.PositionPairShotRule;
import com.badminton.backend.entity.Profile;
import com.badminton.backend.entity.PracticeSession;
import com.badminton.backend.entity.SessionSequenceStep;
import com.badminton.backend.entity.ShotType;
import com.badminton.backend.repository.CourtPositionRepository;
import com.badminton.backend.repository.PracticeSessionRepository;
import com.badminton.backend.repository.SessionPositionSelectionRepository;
import com.badminton.backend.repository.SessionSequenceStepRepository;
import com.badminton.backend.repository.SessionShotSelectionRepository;
import com.badminton.backend.repository.ShotTypeRepository;
import com.badminton.backend.security.CurrentProfileProvider;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PracticeSessionGenerationTest {

    @Test
    void createsExactlyOneOrderedPracticeStepPerPlannedRepetition() {
        PracticeSessionRepository sessions = mock(PracticeSessionRepository.class);
        CourtPositionRepository positions = mock(CourtPositionRepository.class);
        ShotTypeRepository shotTypes = mock(ShotTypeRepository.class);
        SessionPositionSelectionRepository positionSelections = mock(SessionPositionSelectionRepository.class);
        SessionShotSelectionRepository shotSelections = mock(SessionShotSelectionRepository.class);
        SessionSequenceStepRepository sequenceSteps = mock(SessionSequenceStepRepository.class);
        PositionPairShotRuleService rules = mock(PositionPairShotRuleService.class);
        CurrentProfileProvider currentProfileProvider = mock(CurrentProfileProvider.class);

        UUID ownerId = UUID.randomUUID();
        Profile profile = new Profile();
        profile.setId(ownerId);
        when(currentProfileProvider.getCurrentProfile()).thenReturn(profile);
        when(sessions.save(any(PracticeSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CourtPosition player = position((short) 1, "PLAYER_FRONT_LEFT");
        CourtPosition opponent = position((short) 2, "OPPONENT_BACK_RIGHT");
        when(positions.findAllById(any())).thenReturn(List.of(player, opponent));

        ShotType shot = new ShotType();
        shot.setId((short) 3);
        shot.setShotName("Clear");
        shot.setActive(true);
        when(shotTypes.findByIdInAndActiveTrue(List.of((short) 3))).thenReturn(List.of(shot));

        PositionPairShotRule rule = new PositionPairShotRule();
        rule.setPlayerPositionId((short) 1);
        rule.setOpponentPositionId((short) 2);
        rule.setShotTypeId((short) 3);
        when(rules.getValidRulesForPositionPairs(List.of((short) 1), List.of((short) 2)))
                .thenReturn(List.of(rule));
        when(sequenceSteps.saveAll(any())).thenAnswer(invocation -> invocation.getArgument(0));

        PracticeSessionServiceImpl service = new PracticeSessionServiceImpl(
                sessions, positions, shotTypes, positionSelections, shotSelections,
                sequenceSteps, rules, currentProfileProvider);

        CreatePracticeSessionRequest request = new CreatePracticeSessionRequest();
        request.setPlayerPositionIds(List.of((short) 1));
        request.setOpponentPositionIds(List.of((short) 2));
        request.setShotTypeIds(List.of((short) 3));
        request.setPlannedRepetitions(4);
        request.setRecoveryTimeSeconds(3);
        request.setRepetitionDurationSeconds(8);
        request.setPreparationTimeSeconds(5);

        var response = service.createPracticeSession(ownerId, request);

        assertEquals(4, response.getSequenceStepCount());
        org.mockito.ArgumentCaptor<Iterable<SessionSequenceStep>> captured =
                org.mockito.ArgumentCaptor.forClass(Iterable.class);
        org.mockito.Mockito.verify(sequenceSteps).saveAll(captured.capture());
        List<SessionSequenceStep> generated = new java.util.ArrayList<>();
        captured.getValue().forEach(generated::add);

        assertEquals(4, generated.size());
        for (int index = 0; index < generated.size(); index++) {
            SessionSequenceStep step = generated.get(index);
            assertEquals(index + 1, step.getSequenceNumber());
            assertEquals((short) 1, step.getPlayerPositionId());
            assertEquals((short) 2, step.getOpponentPositionId());
            assertEquals((short) 3, step.getShotTypeId());
            assertFalse(step.getCompleted());
            assertFalse(step.getReturnedToCenter());
        }
    }

    private CourtPosition position(short id, String code) {
        CourtPosition position = new CourtPosition();
        position.setId(id);
        position.setPositionCode(code);
        position.setPositionName(code);
        position.setDisplayOrder(id);
        return position;
    }
}
