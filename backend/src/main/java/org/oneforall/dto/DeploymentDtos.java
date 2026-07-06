package org.oneforall.dto;

import jakarta.validation.constraints.NotNull;
import org.oneforall.domain.enums.DeploymentStatus;

import java.time.Instant;

public final class DeploymentDtos {
    private DeploymentDtos() {}

    public record StatusUpdateRequest(
            @NotNull DeploymentStatus status,
            String notes) {}

    public record DeploymentResponse(
            Long id,
            Long helpRequestId,
            Long providerId,
            Long teamId,
            DeploymentStatus status,
            String notes,
            Instant deployedAt,
            Instant completedAt) {}
}
