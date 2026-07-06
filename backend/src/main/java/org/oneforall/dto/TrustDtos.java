package org.oneforall.dto;

import java.util.List;

public final class TrustDtos {
    private TrustDtos() {}

    public record TrustAssessment(
            int trustScore,
            String confidence,
            String tier,
            String summary,
            List<String> positiveSignals,
            List<String> concerns,
            boolean aiPowered) {}
}
