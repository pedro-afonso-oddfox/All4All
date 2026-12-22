package org.all4all.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class NewsDtos {
    private NewsDtos() {}

    /** Input to the AI crisis-brief endpoint — all data comes from the feed, no DB read needed. */
    public record CrisisBriefRequest(
            @NotBlank @Size(max = 1000) String name,
            @Size(max = 50) String crisisType,
            @Size(max = 50) String severity,
            @Size(max = 500) String location,
            @Size(max = 4000) String description,
            @Size(max = 4000) String summary,
            @Size(max = 100) List<@Size(max = 255) String> resourcesNeeded,
            @Size(max = 100) List<@Size(max = 255) String> professionsNeeded,
            int estimatedAffected,
            @Size(max = 2000) String sourceUrl) {}

    /** AI-generated situation report returned to the front-end. */
    public record CrisisBriefResponse(
            String situationOverview,
            String humanitarianImpact,
            String urgentNeeds,
            String backgroundContext,
            String currentResponse,
            String howToHelp) {}

    /** Fast, cheap bullet-point version of {@link CrisisBriefResponse} — the default view;
     *  the full prose report is only generated on demand. */
    public record CrisisBriefSummary(
            List<String> situationOverview,
            List<String> humanitarianImpact,
            List<String> urgentNeeds,
            List<String> backgroundContext,
            List<String> currentResponse,
            List<String> howToHelp) {}

    /** Input to the AI help-request-brief endpoint — comes from the help request record. */
    public record HelpRequestBriefRequest(
            @NotBlank @Size(max = 500) String title,
            @Size(max = 4000) String description,
            @Size(max = 50) String category,
            @Size(max = 50) String urgency,
            @Size(max = 500) String location,
            @Size(max = 100) List<@Size(max = 255) String> requiredSkills,
            int quantityNeeded,
            int quantityFulfilled,
            @Size(max = 500) String crisisName,
            @Size(max = 50) String crisisType) {}

    /** Sent by a provider who wants to volunteer for a crisis directly (no specific help-request). */
    public record VolunteerOfferRequest(
            @Size(max = 5000) String message,
            @Size(max = 100) List<@Size(max = 255) String> skills,
            @Min(0) @Max(100_000) int capacity,
            @Size(max = 20) List<@Size(max = 255) String> selectedOrgEmails) {}

    /** Same as above but includes crisis context inline (for live events with no tracked crisis ID). */
    public record DirectVolunteerRequest(
            @Size(max = 5000) String message,
            @Size(max = 100) List<@Size(max = 255) String> skills,
            @Min(0) @Max(100_000) int capacity,
            @Size(max = 20) List<@Size(max = 255) String> selectedOrgEmails,
            @NotBlank @Size(max = 1000) String crisisName,
            @Size(max = 50) String crisisType,
            @Size(max = 50) String severity,
            @Size(max = 500) String crisisLocation) {}

    /** AI-generated volunteer brief for a specific help request. */
    public record HelpRequestBriefResponse(
            String roleOverview,
            String skillsRequired,
            String fieldConditions,
            String howToPrepare,
            String impact) {}

    /** Fast, cheap bullet-point version of {@link HelpRequestBriefResponse}. */
    public record HelpRequestBriefSummary(
            List<String> roleOverview,
            List<String> skillsRequired,
            List<String> fieldConditions,
            List<String> howToPrepare,
            List<String> impact) {}

    /** Structured result returned by Claude after analyzing a news article. */
    public record AiCrisisAnalysis(
            boolean isCrisis,
            String crisisType,
            String severity,
            String location,
            List<String> resourcesNeeded,
            List<String> skillsNeeded,
            List<String> professionsNeeded,
            int estimatedAffected,
            String briefSummary) {}

    /**
     * A real-time crisis event pushed over SSE.
     * Includes AI-identified resource/skill gaps and direct action links
     * so professionals can apply and donors can pledge immediately.
     */
    public record NewsEvent(
            String id,
            String headline,
            String summary,
            String sourceUrl,
            String location,
            String crisisType,
            String severity,
            List<String> resourcesNeeded,
            List<String> skillsNeeded,
            List<String> professionsNeeded,
            int estimatedAffected,
            Long relatedCrisisId,
            /** Relative URL to browse/apply to help requests for this crisis. */
            String applyUrl,
            /** Relative URL to submit a donation for this crisis. */
            String donateUrl,
            Instant publishedAt) {}
}
