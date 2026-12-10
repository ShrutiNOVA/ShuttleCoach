package com.badminton.backend.dto.response;

public record PositionPairShotRuleResponse(
        Short playerPositionId,
        Short opponentPositionId,
        Short shotTypeId
) {}
