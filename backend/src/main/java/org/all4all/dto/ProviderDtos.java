package org.all4all.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.NeedCategory;
import org.all4all.domain.enums.VerificationTier;

import java.util.Set;

public final class ProviderDtos {
    private ProviderDtos() {}

    public record ProviderRequest(
            @NotBlank @Size(max = 255) String displayName,
            Set<NeedCategory> categories,
            @Size(max = 100) Set<@Size(max = 255) String> skills,
            @Min(0) @Max(100_000) Integer capacity,
            Boolean available,
            @Size(max = 255) String location,
            @Min(-90) @Max(90) Double latitude,
            @Min(-180) @Max(180) Double longitude,
            @Size(max = 2000) String bio,
            @Size(max = 500) @Pattern(regexp = "^$|https?://.*", message = "must be a web address") String linkedinUrl,
            @Size(max = 255) String licenseNumber) {}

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
