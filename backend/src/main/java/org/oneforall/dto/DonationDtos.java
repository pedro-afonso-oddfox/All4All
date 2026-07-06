package org.oneforall.dto;

import jakarta.validation.constraints.NotNull;
import org.oneforall.domain.enums.DonationStatus;
import org.oneforall.domain.enums.DonationType;
import org.oneforall.domain.enums.ResourceCategory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class DonationDtos {
    private DonationDtos() {}

    public record DonationRequest(
            @NotNull DonationType type,
            BigDecimal amount,
            String currency,
            String itemName,
            ResourceCategory itemCategory,
            Integer quantity,
            String unit,
            Long crisisId,
            Long helpRequestId,
            String note) {}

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
