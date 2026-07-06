package org.oneforall.dto;

import jakarta.validation.constraints.NotBlank;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.VerificationTier;

import java.util.Set;

public final class ProviderDtos {
    private ProviderDtos() {}

    public record ProviderRequest(
            @NotBlank String displayName,
            Set<NeedCategory> categories,
            Set<String> skills,
            Integer capacity,
            Boolean available,
            String location,
            Double latitude,
            Double longitude,
            String bio,
            String linkedinUrl,
            String licenseNumber) {}

    public record ProviderResponse(
            Long id,
            Long userId,
            String displayName,
            Set<NeedCategory> categories,
            Set<String> skills,
            int capacity,
            boolean available,
            String location,
            String bio,
            double ratingAvg,
            int ratingCount,
            VerificationTier verificationTier,
            String linkedinUrl,
            String licenseNumber) {}
}
