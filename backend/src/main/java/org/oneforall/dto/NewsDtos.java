package org.oneforall.dto;

import java.time.Instant;
import java.util.List;

public final class NewsDtos {
    private NewsDtos() {}

    /** Input to the AI crisis-brief endpoint — all data comes from the feed, no DB read needed. */
    public record CrisisBriefRequest(
            String name,
            String crisisType,
            String severity,
            String location,
            String description,
            String summary,
            java.util.List<String> resourcesNeeded,
            java.util.List<String> professionsNeeded,
            int estimatedAffected,
            String sourceUrl) {}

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
            String title,
            String description,
            String category,
            String urgency,
            String location,
            List<String> requiredSkills,
            int quantityNeeded,
            int quantityFulfilled,
            String crisisName,
            String crisisType) {}

    /** Sent by a provider who wants to volunteer for a crisis directly (no specific help-request). */
    public record VolunteerOfferRequest(
            String message,
            List<String> skills,
            int capacity,
            List<String> selectedOrgEmails) {}

    /** Same as above but includes crisis context inline (for live events with no tracked crisis ID). */
    public record DirectVolunteerRequest(
            String message,
            List<String> skills,
            int capacity,
            List<String> selectedOrgEmails,
            String crisisName,
            String crisisType,
            String severity,
            String crisisLocation) {}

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
