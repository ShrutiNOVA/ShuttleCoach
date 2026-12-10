package com.badminton.backend.dto.response;

import java.util.UUID;
import java.time.OffsetDateTime;

public class PracticeSessionProgressResponse {
    private String currentPhase;
    private String activeTimerType;
    private Long activeTimerRemainingMs;
    private OffsetDateTime activeTimerStartedAt;
    private UUID activeSequenceStepId;
    private UUID sessionId;
    private String status;
    private Integer plannedRepetitions;
    private Integer completedRepetitions;
    private SessionSequenceStepResponse currentStep;
    private SessionSequenceStepResponse nextStep;
    private Integer recoveryTimeSeconds;
    private Boolean sessionComplete;

    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Integer getPlannedRepetitions() { return plannedRepetitions; }
    public void setPlannedRepetitions(Integer plannedRepetitions) { this.plannedRepetitions = plannedRepetitions; }

    public Integer getCompletedRepetitions() { return completedRepetitions; }
    public void setCompletedRepetitions(Integer completedRepetitions) { this.completedRepetitions = completedRepetitions; }

    public SessionSequenceStepResponse getCurrentStep() { return currentStep; }
    public void setCurrentStep(SessionSequenceStepResponse currentStep) { this.currentStep = currentStep; }

    public SessionSequenceStepResponse getNextStep() { return nextStep; }
    public void setNextStep(SessionSequenceStepResponse nextStep) { this.nextStep = nextStep; }

    public Integer getRecoveryTimeSeconds() { return recoveryTimeSeconds; }
    public void setRecoveryTimeSeconds(Integer recoveryTimeSeconds) { this.recoveryTimeSeconds = recoveryTimeSeconds; }

    public Boolean getSessionComplete() { return sessionComplete; }
    public void setSessionComplete(Boolean sessionComplete) { this.sessionComplete = sessionComplete; }
    public String getCurrentPhase() { return currentPhase; }
    public void setCurrentPhase(String value) { currentPhase = value; }
    public String getActiveTimerType() { return activeTimerType; }
    public void setActiveTimerType(String value) { activeTimerType = value; }
    public Long getActiveTimerRemainingMs() { return activeTimerRemainingMs; }
    public void setActiveTimerRemainingMs(Long value) { activeTimerRemainingMs = value; }
    public OffsetDateTime getActiveTimerStartedAt() { return activeTimerStartedAt; }
    public void setActiveTimerStartedAt(OffsetDateTime value) { activeTimerStartedAt = value; }
    public UUID getActiveSequenceStepId() { return activeSequenceStepId; }
    public void setActiveSequenceStepId(UUID value) { activeSequenceStepId = value; }
}
