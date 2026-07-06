package org.oneforall.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.oneforall.domain.enums.ResourceCategory;

public final class ResourceDtos {
    private ResourceDtos() {}

    public record ResourceRequest(
            @NotBlank String name,
            @NotNull ResourceCategory category,
            Integer quantity,
            Integer quantityAvailable,
            String unit,
            Long ownerProviderId,
            Boolean available,
            String location,
            String description) {}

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
