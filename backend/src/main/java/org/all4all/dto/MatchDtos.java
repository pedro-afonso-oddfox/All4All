package org.all4all.dto;

import org.all4all.dto.ProviderDtos.ProviderResponse;
import org.all4all.dto.ResourceDtos.ResourceResponse;

import java.util.List;

public final class MatchDtos {
    private MatchDtos() {}

    /** A ranked provider suggestion for a need, with a score and human-readable reasons. */
    public record ProviderMatch(
            ProviderResponse provider,
            int score,
            List<String> reasons) {}

    public record MatchResult(
            Long helpRequestId,
            List<ProviderMatch> providers,
            List<ResourceResponse> resources) {}
}
