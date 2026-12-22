package org.all4all.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.NeedCategory;
import org.all4all.domain.enums.RequestStatus;
import org.all4all.domain.enums.Urgency;

import java.util.Set;

public final class HelpRequestDtos {
    private HelpRequestDtos() {}

    public record CreateHelpRequest(
            @NotNull Long crisisId,
            @NotBlank @Size(max = 255) String title,
            @NotNull NeedCategory category,
            Urgency urgency,
            @Size(max = 2000) String description,
            @Min(1) @Max(1_000_000) Integer quantityNeeded,
            @Size(max = 50) Set<@Size(max = 255) String> requiredSkills,
            @Size(max = 255) String location,
            @Min(-90) @Max(90) Double latitude,
            @Min(-180) @Max(180) Double longitude) {}

    public record HelpRequestResponse(
            Long id,
            Long crisisId,
            String crisisName,
            Long requesterId,
            String title,
            NeedCategory category,
            Urgency urgency,
            RequestStatus status,
            String description,
            int quantityNeeded,
            int quantityFulfilled,
            Set<String> requiredSkills,
            String location) {}
}
