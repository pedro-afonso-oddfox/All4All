package org.all4all.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.CrisisStatus;
import org.all4all.domain.enums.CrisisType;
import org.all4all.domain.enums.Severity;

import java.time.LocalDate;

public final class CrisisDtos {
    private CrisisDtos() {}

    public record CrisisRequest(
            @NotBlank @Size(max = 255) String name,
            @NotNull CrisisType type,
            @NotNull Severity severity,
            CrisisStatus status,
            @Size(max = 255) String location,
            @Min(-90) @Max(90) Double latitude,
            @Min(-180) @Max(180) Double longitude,
            @Size(max = 2000) String description,
            LocalDate startedOn,
            @Size(max = 255) String sourceName,
            @Size(max = 1000) @Pattern(regexp = "^$|https?://.*", message = "must be a web address") String sourceUrl,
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
            @NotBlank @Size(max = 1000) String headline,
            String location,
            String crisisType,
            String severity,
            String summary) {}
}
