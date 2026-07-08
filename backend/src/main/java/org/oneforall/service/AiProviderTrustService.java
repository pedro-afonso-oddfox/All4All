package org.oneforall.service;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.Model;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.oneforall.dto.ProviderDtos.ProviderResponse;
import org.oneforall.dto.TrustDtos.TrustAssessment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AiProviderTrustService {

    private static final Logger log = LoggerFactory.getLogger(AiProviderTrustService.class);

    private final ObjectMapper objectMapper;
    private final TtlCache<ProviderResponse, TrustAssessment> cache =
            new TtlCache<>(java.time.Duration.ofHours(24).toMillis());
    private AnthropicClient client;
    private boolean available = false;

    public AiProviderTrustService(
            @Value("${allforall.anthropic.api-key:}") String configuredKey,
            ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        String apiKey = (configuredKey != null && !configuredKey.isBlank())
                ? configuredKey
                : System.getenv("ANTHROPIC_API_KEY");
        if (apiKey != null && !apiKey.isBlank()) {
            try {
                this.client = AnthropicOkHttpClient.builder().apiKey(apiKey).build();
                this.available = true;
                log.info("AI provider trust service ready");
            } catch (Exception e) {
                log.warn("Failed to initialize Anthropic client for trust service: {}", e.getMessage());
            }
        } else {
            log.warn("ANTHROPIC_API_KEY not set — trust assessments will use heuristic fallback");
        }
    }

    public TrustAssessment assess(ProviderResponse provider) {
        return cache.get(provider, () -> doAssess(provider));
    }

    private TrustAssessment doAssess(ProviderResponse provider) {
        if (available) {
            try {
                MessageCreateParams params = MessageCreateParams.builder()
                        .model(Model.of("claude-haiku-4-5-20251001"))
                        .maxTokens(512L)
                        .addUserMessage(buildPrompt(provider))
                        .build();

                Message response = client.messages().create(params);
                String text = response.content().stream()
                        .flatMap(block -> block.text().stream())
                        .map(tb -> tb.text())
                        .collect(Collectors.joining());

                TrustAssessment ai = objectMapper.readValue(extractJson(text), TrustAssessment.class);
                return new TrustAssessment(
                        ai.trustScore(), ai.confidence(), ai.tier(),
                        ai.summary(), ai.positiveSignals(), ai.concerns(), true);
            } catch (Exception e) {
                log.warn("AI trust assessment failed for provider {}: {} — using heuristic", provider.id(), e.getMessage());
            }
        }
        return heuristicFallback(provider);
    }

    // ── heuristic fallback ────────────────────────────────────────────────────

    private TrustAssessment heuristicFallback(ProviderResponse provider) {
        int score = 20;
        List<String> positive = new ArrayList<>();
        List<String> concerns = new ArrayList<>();

        boolean hasBio = provider.bio() != null && !provider.bio().isBlank();
        boolean hasSkills = provider.skills() != null && !provider.skills().isEmpty();
        boolean hasCategories = provider.categories() != null && !provider.categories().isEmpty();
        boolean hasLocation = provider.location() != null && !provider.location().isBlank();

        if (hasBio) { score += 15; positive.add("Detailed bio provided"); }
        if (hasSkills) { score += 10; positive.add("Skills listed"); }
        if (hasCategories) { score += 10; positive.add("Expertise areas specified"); }
        if (hasLocation) { score += 5; positive.add("Location provided"); }

        if (provider.ratingCount() >= 5 && provider.ratingAvg() >= 4.0) {
            score += 25;
            positive.add(String.format("Strong rating: %.1f/5 across %d reviews", provider.ratingAvg(), provider.ratingCount()));
        } else if (provider.ratingCount() >= 1 && provider.ratingAvg() >= 3.5) {
            score += 15;
            positive.add(String.format("%.1f/5 rating from %d review(s)", provider.ratingAvg(), provider.ratingCount()));
        } else if (provider.ratingCount() == 0) {
            concerns.add("No reviews yet — new to the platform");
        }

        score = Math.min(score, 100);

        String tier;
        String confidence;
        String summary;

        if (provider.ratingCount() >= 5 && provider.ratingAvg() >= 4.0 && hasBio) {
            tier = "TRUSTED"; confidence = "HIGH";
            summary = String.format("%s has an established track record with a %.1f/5 average across %d deployments and a complete profile.",
                    provider.displayName(), provider.ratingAvg(), provider.ratingCount());
        } else if (hasBio && (hasSkills || hasCategories)) {
            tier = "PROMISING"; confidence = "MEDIUM";
            summary = String.format("%s has a credible, well-filled profile. No prior reviews on this platform yet.",
                    provider.displayName());
        } else {
            tier = "UNVERIFIED"; confidence = "LOW";
            summary = String.format("%s has a minimal profile. Consider requesting more information before accepting.",
                    provider.displayName());
        }

        return new TrustAssessment(score, confidence, tier, summary, positive, concerns, false);
    }

    // ── Claude prompt ─────────────────────────────────────────────────────────

    private String buildPrompt(ProviderResponse p) {
        String skills = (p.skills() == null || p.skills().isEmpty()) ? "none listed" : String.join(", ", p.skills());
        String categories = (p.categories() == null || p.categories().isEmpty()) ? "none listed"
                : p.categories().stream().map(Enum::name).collect(Collectors.joining(", "));
        String ratingInfo = p.ratingCount() == 0
                ? "No reviews yet (new to platform)"
                : String.format("%.1f/5 average from %d review(s)", p.ratingAvg(), p.ratingCount());

        return """
                You are a trust verification assistant for AllForAll, a humanitarian aid coordination platform.
                Assess this provider's trustworthiness for crisis response deployment based only on their profile.

                Provider profile:
                - Name: %s
                - Location: %s
                - Bio: %s
                - Skills: %s
                - Expertise areas: %s
                - Capacity: %d
                - Reviews: %s

                Guidelines:
                - New providers with no reviews but credible bios and relevant skills should be PROMISING, not penalised
                - CAUTION is only for inconsistencies, implausible claims, or vague/suspicious profiles
                - Be concise and fair — many genuine helpers are new to the platform

                Respond ONLY with JSON, no markdown:
                {
                  "trustScore": 0-100,
                  "confidence": "HIGH" | "MEDIUM" | "LOW",
                  "tier": "TRUSTED" | "PROMISING" | "UNVERIFIED" | "CAUTION",
                  "summary": "1-2 sentence assessment",
                  "positiveSignals": ["signal1", "signal2"],
                  "concerns": [],
                  "aiPowered": true
                }
                """.formatted(
                p.displayName(),
                p.location() != null ? p.location() : "not specified",
                p.bio() != null && !p.bio().isBlank() ? p.bio() : "no bio provided",
                skills,
                categories,
                p.capacity(),
                ratingInfo);
    }

    private String extractJson(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        return (start >= 0 && end > start) ? text.substring(start, end + 1) : text;
    }
}
