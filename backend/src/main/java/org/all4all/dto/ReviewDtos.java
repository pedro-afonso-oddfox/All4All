package org.all4all.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ReviewDtos {
    private ReviewDtos() {}

    public record ReviewRequest(
            @NotNull Long deploymentId,
            @Min(1) @Max(5) int rating,
            @Size(max = 255) String comment) {}

    public record ReviewResponse(
            Long id,
            Long deploymentId,
            Long providerId,
            Long authorId,
            int rating,
            String comment) {}
}
