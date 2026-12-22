package org.all4all.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.ApplicationStatus;

import java.util.List;

public final class ApplicationDtos {
    private ApplicationDtos() {}

    public record ApplyRequest(
            @Size(max = 2000) String message,
            @Min(1) @Max(100_000) Integer proposedCapacity,
            @Size(max = 20) List<@Size(max = 255) String> selectedOrgEmails) {}

    public record ApplicationResponse(
            Long id,
            Long helpRequestId,
            Long providerId,
            String providerName,
            ApplicationStatus status,
            String message,
            int proposedCapacity) {}
}
