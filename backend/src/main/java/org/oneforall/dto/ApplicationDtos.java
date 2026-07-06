package org.oneforall.dto;

import org.oneforall.domain.enums.ApplicationStatus;

import java.util.List;

public final class ApplicationDtos {
    private ApplicationDtos() {}

    public record ApplyRequest(
            String message,
            Integer proposedCapacity,
            List<String> selectedOrgEmails) {}

    public record ApplicationResponse(
            Long id,
            Long helpRequestId,
            Long providerId,
            String providerName,
            ApplicationStatus status,
            String message,
            int proposedCapacity) {}
}
