package org.oneforall.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.oneforall.domain.enums.TeamStatus;

import java.util.Set;

public final class TeamDtos {
    private TeamDtos() {}

    public record TeamRequest(
            @NotBlank String name,
            Long crisisId,
            TeamStatus status,
            String notes) {}

    public record MemberIdsRequest(@NotEmpty Set<Long> providerIds) {}

    public record ResourceIdsRequest(@NotEmpty Set<Long> resourceIds) {}

    public record TeamResponse(
            Long id,
            String name,
            TeamStatus status,
            Long coordinatorId,
            Long crisisId,
            Set<Long> memberIds,
            Set<Long> resourceIds,
            String notes) {}
}
