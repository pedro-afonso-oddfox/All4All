package org.oneforall.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.oneforall.domain.enums.CrisisStatus;
import org.oneforall.domain.enums.CrisisType;
import org.oneforall.domain.enums.Severity;

import java.time.LocalDate;

public final class CrisisDtos {
    private CrisisDtos() {}

    public record CrisisRequest(
            @NotBlank String name,
            @NotNull CrisisType type,
            @NotNull Severity severity,
            CrisisStatus status,
            String location,
            Double latitude,
            Double longitude,
            String description,
            LocalDate startedOn,
            String sourceName,
            String sourceUrl,
            Boolean verified) {}

    public record CrisisResponse(
            Long id,
            String name,
            CrisisType type,
            Severity severity,
            CrisisStatus status,
            String location,
            Double latitude,
            Double longitude,
            String description,
            LocalDate startedOn,
            String sourceName,
            String sourceUrl,
            boolean verified) {}

    /** Sent by the frontend when a user picks a live news event that has no crisis in the DB yet. */
    public record NewsEventPromoteRequest(
            String headline,
            String location,
            String crisisType,
            String severity,
            String summary) {}
}
