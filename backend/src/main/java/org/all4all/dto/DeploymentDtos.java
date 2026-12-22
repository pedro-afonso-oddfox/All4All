package org.all4all.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.DeploymentStatus;

import java.time.Instant;

public final class DeploymentDtos {
    private DeploymentDtos() {}

    public record StatusUpdateRequest(
            @NotNull DeploymentStatus status,
            @Size(max = 500) String notes) {}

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
