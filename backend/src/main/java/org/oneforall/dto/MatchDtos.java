package org.oneforall.dto;

import org.oneforall.dto.ProviderDtos.ProviderResponse;
import org.oneforall.dto.ResourceDtos.ResourceResponse;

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
