package org.all4all.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.DonationStatus;
import org.all4all.domain.enums.DonationType;
import org.all4all.domain.enums.ResourceCategory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class DonationDtos {
    private DonationDtos() {}

    public record DonationRequest(
            @NotNull DonationType type,
            @Positive @DecimalMax("100000000") BigDecimal amount,
            @Size(max = 10) String currency,
            @Size(max = 255) String itemName,
            ResourceCategory itemCategory,
            @Positive Integer quantity,
            @Size(max = 50) String unit,
            Long crisisId,
            Long helpRequestId,
            @Size(max = 1000) String note) {}

    public record DonationStatusUpdate(
            @NotNull DonationStatus status,
            Long distributedByTeamId) {}

    public record DonationResponse(
            Long id,
            Long donorId,
            DonationType type,
            DonationStatus status,
            BigDecimal amount,
            String currency,
            String itemName,
            ResourceCategory itemCategory,
            Integer quantity,
            String unit,
            Long crisisId,
            Long helpRequestId,
            Long distributedByTeamId,
            String note,
            LocalDateTime impactReportedAt,
            String impactSummary) {}
}
