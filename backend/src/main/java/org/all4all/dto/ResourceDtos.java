package org.all4all.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.ResourceCategory;

public final class ResourceDtos {
    private ResourceDtos() {}

    public record ResourceRequest(
            @NotBlank @Size(max = 255) String name,
            @NotNull ResourceCategory category,
            @PositiveOrZero Integer quantity,
            @PositiveOrZero Integer quantityAvailable,
            @Size(max = 50) String unit,
            Long ownerProviderId,
            Boolean available,
            @Size(max = 255) String location,
            @Size(max = 255) String description) {}

    public record ResourceResponse(
            Long id,
            String name,
            ResourceCategory category,
            int quantity,
            int quantityAvailable,
            String unit,
            Long ownerId,
            boolean available,
            String location,
            String description) {}
}
