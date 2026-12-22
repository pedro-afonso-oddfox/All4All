package org.all4all.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.TeamStatus;

import java.util.Set;

public final class TeamDtos {
    private TeamDtos() {}

    public record TeamRequest(
            @NotBlank @Size(max = 255) String name,
            Long crisisId,
            TeamStatus status,
            @Size(max = 255) String notes) {}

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
