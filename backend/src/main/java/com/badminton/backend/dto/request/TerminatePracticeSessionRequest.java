package com.badminton.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TerminatePracticeSessionRequest(
        @NotBlank @Size(max = 100) String reason
) {}
