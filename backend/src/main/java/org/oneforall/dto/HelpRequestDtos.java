package org.oneforall.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.RequestStatus;
import org.oneforall.domain.enums.Urgency;

import java.util.Set;

public final class HelpRequestDtos {
    private HelpRequestDtos() {}

    public record CreateHelpRequest(
            @NotNull Long crisisId,
            @NotBlank String title,
            @NotNull NeedCategory category,
            Urgency urgency,
            String description,
            Integer quantityNeeded,
            Set<String> requiredSkills,
            String location,
            Double latitude,
            Double longitude) {}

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
