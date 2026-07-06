package org.oneforall.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public final class ReviewDtos {
    private ReviewDtos() {}

    public record ReviewRequest(
            @NotNull Long deploymentId,
            @Min(1) @Max(5) int rating,
            String comment) {}

    public record ReviewResponse(
            Long id,
            Long deploymentId,
            Long providerId,
            Long authorId,
            int rating,
            String comment) {}
}
