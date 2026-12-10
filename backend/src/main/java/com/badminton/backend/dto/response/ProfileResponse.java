package com.badminton.backend.dto.response;

import java.time.OffsetDateTime;
public record ProfileResponse(
        String fullName,
        String avatarUrl,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {}
