package org.oneforall.dto;

import java.math.BigDecimal;
import java.util.List;

public final class TransparencyDtos {
    private TransparencyDtos() {}

    public record TransparencyStats(
            long totalDonationsCount,
            BigDecimal totalDonationsAmount,
            String currency,
            long pledgedCount,
            long receivedCount,
            long allocatedCount,
            long distributedCount,
            long activeCrisesCount,
            long openHelpRequestsCount,
            long deployedProvidersCount,
            List<CrisisBreakdown> topCrises) {}

    public record CrisisBreakdown(
            Long crisisId,
            String crisisName,
            long donationCount,
            BigDecimal totalAmount) {}
}
