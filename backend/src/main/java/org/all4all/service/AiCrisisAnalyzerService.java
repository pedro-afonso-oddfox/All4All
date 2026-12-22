package org.all4all.service;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.Model;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.all4all.dto.NewsDtos.AiCrisisAnalysis;
import org.all4all.dto.NewsDtos.CrisisBriefRequest;
import org.all4all.dto.NewsDtos.CrisisBriefResponse;
import org.all4all.dto.NewsDtos.CrisisBriefSummary;
import org.all4all.dto.NewsDtos.HelpRequestBriefRequest;
import org.all4all.dto.NewsDtos.HelpRequestBriefResponse;
import org.all4all.dto.NewsDtos.HelpRequestBriefSummary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class AiCrisisAnalyzerService {

    private static final Logger log = LoggerFactory.getLogger(AiCrisisAnalyzerService.class);

    private final ObjectMapper objectMapper;
    private final AiBudget budget;
    private final TtlCache<CrisisBriefRequest, CrisisBriefResponse> briefCache =
            new TtlCache<>(java.time.Duration.ofHours(24).toMillis());
    private final TtlCache<HelpRequestBriefRequest, HelpRequestBriefResponse> helpRequestBriefCache =
            new TtlCache<>(java.time.Duration.ofHours(24).toMillis());
    private final TtlCache<CrisisBriefRequest, CrisisBriefSummary> briefSummaryCache =
            new TtlCache<>(java.time.Duration.ofHours(24).toMillis());
    private final TtlCache<HelpRequestBriefRequest, HelpRequestBriefSummary> helpRequestBriefSummaryCache =
            new TtlCache<>(java.time.Duration.ofHours(24).toMillis());
    private AnthropicClient client;
    private boolean available = false;

    public AiCrisisAnalyzerService(
            @Value("${allforall.anthropic.api-key:}") String configuredKey,
            ObjectMapper objectMapper,
            AiBudget budget) {
        this.objectMapper = objectMapper;
        this.budget = budget;
        String apiKey = (configuredKey != null && !configuredKey.isBlank())
                ? configuredKey
                : System.getenv("ANTHROPIC_API_KEY");
        if (apiKey != null && !apiKey.isBlank()) {
            try {
                this.client = AnthropicOkHttpClient.builder().apiKey(apiKey).build();
                this.available = true;
                log.info("AI crisis analyzer ready (Claude Opus 4.8)");
            } catch (Exception e) {
                log.warn("Failed to initialize Anthropic client: {}", e.getMessage());
            }
        } else {
            log.warn("ANTHROPIC_API_KEY not set — using keyword-based fallback");
        }
    }

    public boolean isAvailable() {
        return available;
    }

    // ── Crisis brief (AI-powered detail page) ────────────────────────────────

    public CrisisBriefResponse generateBrief(CrisisBriefRequest req) {
        return briefCache.get(req, () -> {
            if (available) budget.spend();
            return doGenerateBrief(req);
        });
    }

    private CrisisBriefResponse doGenerateBrief(CrisisBriefRequest req) {
        if (available) {
            try {
                MessageCreateParams params = MessageCreateParams.builder()
                        .model(Model.of("claude-sonnet-4-6"))
                        .maxTokens(3000L)
                        .addUserMessage(buildBriefPrompt(req))
                        .build();

                Message response = client.messages().create(params);
                String text = response.content().stream()
                        .flatMap(block -> block.text().stream())
                        .map(tb -> tb.text())
                        .collect(Collectors.joining());

                return objectMapper.readValue(extractJson(text), CrisisBriefResponse.class);
            } catch (Exception e) {
                log.warn("Brief generation failed for '{}': {}", req.name(), e.getMessage());
            }
        }
        return fallbackBrief(req);
    }

    private CrisisBriefResponse fallbackBrief(CrisisBriefRequest req) {
        String name = req.name() != null ? req.name() : "Unknown crisis";
        String loc  = req.location() != null ? " in " + req.location() : "";
        return new CrisisBriefResponse(
                name + loc + " is an ongoing humanitarian emergency requiring coordinated response.",
                req.estimatedAffected() > 0
                        ? "Approximately " + String.format("%,d", req.estimatedAffected()) + " people are estimated to be affected."
                        : "The full scale of impact is still being assessed.",
                req.resourcesNeeded() != null && !req.resourcesNeeded().isEmpty()
                        ? "Critical resources needed: " + String.join(", ", req.resourcesNeeded()) + "."
                        : "Humanitarian resources and skilled volunteers are urgently needed.",
                req.description() != null ? req.description() : "Details are still emerging as the situation develops.",
                "Humanitarian organizations and local authorities are coordinating the response on the ground.",
                "You can help by donating, offering professional skills, or volunteering through the platform.");
    }

    private String buildBriefPrompt(CrisisBriefRequest req) {
        String resources = (req.resourcesNeeded() != null && !req.resourcesNeeded().isEmpty())
                ? String.join(", ", req.resourcesNeeded()) : "not specified";
        String professions = (req.professionsNeeded() != null && !req.professionsNeeded().isEmpty())
                ? String.join(", ", req.professionsNeeded()) : "not specified";
        String affected = req.estimatedAffected() > 0
                ? String.format("%,d", req.estimatedAffected()) + " people" : "unknown";
        String desc = (req.description() != null && !req.description().isBlank()) ? req.description() : "—";
        String summary = (req.summary() != null && !req.summary().isBlank()) ? req.summary() : "—";
        String location = (req.location() != null && !req.location().isBlank()) ? req.location() : "unknown";

        return """
                You are a senior humanitarian aid analyst for AllForAll, a global crisis response coordination platform.
                Your job is to produce an authoritative, actionable situation report that helps donors, volunteers, and aid coordinators understand a crisis and decide how to help.

                Use ALL available data below as your primary source. Then apply your real-world knowledge about the crisis type, region, and typical humanitarian response patterns to fill any gaps, add context, and draw your own conclusions about what is truly needed — even when the provided data is sparse.

                === CRISIS DATA ===
                Name:              %s
                Type:              %s
                Severity:          %s
                Location:          %s
                Description:       %s
                News summary:      %s
                Known resources needed:   %s
                Known professions needed: %s
                Estimated affected:       %s
                Source URL:               %s

                === YOUR TASK ===
                Analyze this data and produce a comprehensive situation report. Follow these rules:

                1. SITUATION OVERVIEW — Synthesize ALL provided data into a clear 2-3 sentence overview. State what is happening, where, and why it matters right now.

                2. HUMANITARIAN IMPACT — Quantify human suffering: displacement, casualties, loss of shelter/food/water. Use the provided affected count if available; otherwise estimate based on severity and type. Reference vulnerable groups (children, elderly, internally displaced persons).

                3. URGENT NEEDS — DERIVE what is critically needed by reasoning from the crisis type, severity, and location. Do NOT simply repeat the "known resources" list — expand it using your knowledge. For example: a CRITICAL flood needs clean water systems, water purification kits, inflatable rescue boats, medical teams for waterborne disease prevention. A WAR crisis needs trauma surgeons, mental health support, secure evacuation corridors. Be specific and prioritize by urgency.

                4. BACKGROUND CONTEXT — Use your knowledge to explain the historical, geopolitical, or environmental factors that led to this crisis. Why did it happen? Is this part of a recurring pattern? What makes this location vulnerable?

                5. CURRENT RESPONSE — Describe what international bodies (UN, ICRC, MSF, WFP, UNHCR), regional governments, and local authorities are typically doing or should be doing in a crisis of this type and severity. If you know of active operations in this area, mention them.

                6. HOW TO HELP — Give concrete, specific actions platform users can take: which types of donations matter most, which professional skills are most transferable, what volunteering looks like on the ground vs. remotely.

                Respond ONLY with a valid JSON object — no markdown fences, no preamble, no explanation:
                {
                  "situationOverview": "...",
                  "humanitarianImpact": "...",
                  "urgentNeeds": "...",
                  "backgroundContext": "...",
                  "currentResponse": "...",
                  "howToHelp": "..."
                }
                """.formatted(
                req.name(), req.crisisType(), req.severity(), location,
                desc, summary, resources, professions, affected,
                req.sourceUrl() != null ? req.sourceUrl() : "—");
    }

    // ── Crisis brief summary (fast bullets — default view; full report is on-demand) ──

    public CrisisBriefSummary generateBriefSummary(CrisisBriefRequest req) {
        return briefSummaryCache.get(req, () -> {
            if (available) budget.spend();
            return doGenerateBriefSummary(req);
        });
    }

    private CrisisBriefSummary doGenerateBriefSummary(CrisisBriefRequest req) {
        if (available) {
            try {
                MessageCreateParams params = MessageCreateParams.builder()
                        .model(Model.of("claude-haiku-4-5-20251001"))
                        .maxTokens(1024L)
                        .addUserMessage(buildBriefSummaryPrompt(req))
                        .build();

                Message response = client.messages().create(params);
                String text = response.content().stream()
                        .flatMap(block -> block.text().stream())
                        .map(tb -> tb.text())
                        .collect(Collectors.joining());

                return objectMapper.readValue(extractJson(text), CrisisBriefSummary.class);
            } catch (Exception e) {
                log.warn("Brief summary generation failed for '{}': {}", req.name(), e.getMessage());
            }
        }
        return fallbackBriefSummary(req);
    }

    private CrisisBriefSummary fallbackBriefSummary(CrisisBriefRequest req) {
        CrisisBriefResponse full = fallbackBrief(req);
        return new CrisisBriefSummary(
                List.of(full.situationOverview()),
                List.of(full.humanitarianImpact()),
                List.of(full.urgentNeeds()),
                List.of(full.backgroundContext()),
                List.of(full.currentResponse()),
                List.of(full.howToHelp()));
    }

    private String buildBriefSummaryPrompt(CrisisBriefRequest req) {
        String resources = (req.resourcesNeeded() != null && !req.resourcesNeeded().isEmpty())
                ? String.join(", ", req.resourcesNeeded()) : "not specified";
        String professions = (req.professionsNeeded() != null && !req.professionsNeeded().isEmpty())
                ? String.join(", ", req.professionsNeeded()) : "not specified";
        String affected = req.estimatedAffected() > 0
                ? String.format("%,d", req.estimatedAffected()) + " people" : "unknown";
        String desc = (req.description() != null && !req.description().isBlank()) ? req.description() : "—";
        String summary = (req.summary() != null && !req.summary().isBlank()) ? req.summary() : "—";
        String location = (req.location() != null && !req.location().isBlank()) ? req.location() : "unknown";

        return """
                You are a humanitarian aid analyst for AllForAll. Produce a FAST, SCANNABLE bullet-point \
                summary of this crisis — not prose. A donor should grasp the whole thing in 15 seconds.

                === CRISIS DATA ===
                Name:              %s
                Type:              %s
                Severity:          %s
                Location:          %s
                Description:       %s
                News summary:      %s
                Known resources needed:   %s
                Known professions needed: %s
                Estimated affected:       %s

                === YOUR TASK ===
                For each of the 6 sections below, write 2-3 short bullet points. Each bullet: under 14 words, \
                a plain factual statement, no trailing punctuation, no filler ("Additionally", "It is important to note").
                Use your own knowledge of the crisis type/region to fill gaps — do not just repeat "not specified".

                1. situationOverview — what's happening and where
                2. humanitarianImpact — who / how many are affected
                3. urgentNeeds — top specific resources or skills needed right now
                4. backgroundContext — why this is happening (1-2 bullets max)
                5. currentResponse — who is responding on the ground
                6. howToHelp — concrete actions a donor or volunteer can take

                Respond ONLY with a valid JSON object — no markdown fences, no preamble:
                {
                  "situationOverview": ["...", "..."],
                  "humanitarianImpact": ["...", "..."],
                  "urgentNeeds": ["...", "..."],
                  "backgroundContext": ["...", "..."],
                  "currentResponse": ["...", "..."],
                  "howToHelp": ["...", "..."]
                }
                """.formatted(
                req.name(), req.crisisType(), req.severity(), location,
                desc, summary, resources, professions, affected);
    }

    // ── Help-request brief (volunteer-facing detail page) ─────────────────────

    public HelpRequestBriefResponse generateHelpRequestBrief(HelpRequestBriefRequest req) {
        return helpRequestBriefCache.get(req, () -> {
            if (available) budget.spend();
            return doGenerateHelpRequestBrief(req);
        });
    }

    private HelpRequestBriefResponse doGenerateHelpRequestBrief(HelpRequestBriefRequest req) {
        if (available) {
            try {
                MessageCreateParams params = MessageCreateParams.builder()
                        .model(Model.of("claude-sonnet-4-6"))
                        .maxTokens(2000L)
                        .addUserMessage(buildHelpRequestBriefPrompt(req))
                        .build();

                Message response = client.messages().create(params);
                String text = response.content().stream()
                        .flatMap(block -> block.text().stream())
                        .map(tb -> tb.text())
                        .collect(Collectors.joining());

                return objectMapper.readValue(extractJson(text), HelpRequestBriefResponse.class);
            } catch (Exception e) {
                log.warn("Help-request brief failed for '{}': {}", req.title(), e.getMessage());
            }
        }
        return fallbackHelpRequestBrief(req);
    }

    private HelpRequestBriefResponse fallbackHelpRequestBrief(HelpRequestBriefRequest req) {
        String skills = (req.requiredSkills() != null && !req.requiredSkills().isEmpty())
                ? String.join(", ", req.requiredSkills()) : "relevant humanitarian skills";
        return new HelpRequestBriefResponse(
                req.title() + (req.location() != null ? " in " + req.location() : "") + " — " + req.urgency() + " urgency.",
                "Required skills: " + skills + ".",
                req.location() != null ? "Deployment location: " + req.location() + ". Conditions vary by region." : "Field conditions depend on the crisis location.",
                "Ensure you have the required skills and are physically prepared. Coordinate with the requesting organisation before departure.",
                (req.quantityNeeded() - req.quantityFulfilled()) + " position(s) still needed — your contribution will directly support affected communities.");
    }

    private String buildHelpRequestBriefPrompt(HelpRequestBriefRequest req) {
        String skills = (req.requiredSkills() != null && !req.requiredSkills().isEmpty())
                ? String.join(", ", req.requiredSkills()) : "not specified";
        int remaining = req.quantityNeeded() - req.quantityFulfilled();

        return """
                You are a humanitarian deployment advisor for AllForAll, a global aid coordination platform.
                A volunteer or skilled professional is viewing a help request and needs clear, honest information to decide whether to apply.

                Write from the volunteer's perspective — practical, encouraging but realistic. Use your knowledge of the crisis type and region to add context the coordinator didn't write down.

                === HELP REQUEST DATA ===
                Title:           %s
                Description:     %s
                Category:        %s
                Urgency:         %s
                Location:        %s
                Required skills: %s
                Positions:       %d needed, %d filled, %d still open
                Crisis:          %s (%s)

                === YOUR TASK ===
                Produce a volunteer-focused brief with exactly these five sections:

                1. ROLE OVERVIEW — 2-3 sentences explaining what this role involves day-to-day, why it matters, and what the volunteer will actually be doing on the ground or remotely.

                2. SKILLS REQUIRED — Go beyond the listed tags. Use your knowledge of the category and crisis type to describe the specific sub-skills, certifications, or experience levels that will be most valuable. Be honest about what is truly needed vs. nice-to-have.

                3. FIELD CONDITIONS — What should the volunteer realistically expect? Climate, security situation, infrastructure, accommodation, local context. Use your knowledge of the location and crisis type. Don't sugarcoat serious conditions.

                4. HOW TO PREPARE — Concrete steps before applying or deploying: relevant training, equipment to bring, documents needed (visas, medical clearances), vaccinations, coordination steps.

                5. IMPACT — In specific terms, what difference will filling this role make? Who benefits and how? Make this motivating and grounded.

                Respond ONLY with a valid JSON object — no markdown fences, no preamble:
                {
                  "roleOverview": "...",
                  "skillsRequired": "...",
                  "fieldConditions": "...",
                  "howToPrepare": "...",
                  "impact": "..."
                }
                """.formatted(
                req.title(),
                req.description() != null && !req.description().isBlank() ? req.description() : "—",
                req.category(),
                req.urgency(),
                req.location() != null && !req.location().isBlank() ? req.location() : "unknown",
                skills,
                req.quantityNeeded(), req.quantityFulfilled(), remaining,
                req.crisisName() != null ? req.crisisName() : "—",
                req.crisisType() != null ? req.crisisType() : "—");
    }

    // ── Help-request brief summary (fast bullets — default view) ──────────────

    public HelpRequestBriefSummary generateHelpRequestBriefSummary(HelpRequestBriefRequest req) {
        return helpRequestBriefSummaryCache.get(req, () -> {
            if (available) budget.spend();
            return doGenerateHelpRequestBriefSummary(req);
        });
    }

    private HelpRequestBriefSummary doGenerateHelpRequestBriefSummary(HelpRequestBriefRequest req) {
        if (available) {
            try {
                MessageCreateParams params = MessageCreateParams.builder()
                        .model(Model.of("claude-haiku-4-5-20251001"))
                        .maxTokens(768L)
                        .addUserMessage(buildHelpRequestBriefSummaryPrompt(req))
                        .build();

                Message response = client.messages().create(params);
                String text = response.content().stream()
                        .flatMap(block -> block.text().stream())
                        .map(tb -> tb.text())
                        .collect(Collectors.joining());

                return objectMapper.readValue(extractJson(text), HelpRequestBriefSummary.class);
            } catch (Exception e) {
                log.warn("Help-request brief summary failed for '{}': {}", req.title(), e.getMessage());
            }
        }
        return fallbackHelpRequestBriefSummary(req);
    }

    private HelpRequestBriefSummary fallbackHelpRequestBriefSummary(HelpRequestBriefRequest req) {
        HelpRequestBriefResponse full = fallbackHelpRequestBrief(req);
        return new HelpRequestBriefSummary(
                List.of(full.roleOverview()),
                List.of(full.skillsRequired()),
                List.of(full.fieldConditions()),
                List.of(full.howToPrepare()),
                List.of(full.impact()));
    }

    private String buildHelpRequestBriefSummaryPrompt(HelpRequestBriefRequest req) {
        String skills = (req.requiredSkills() != null && !req.requiredSkills().isEmpty())
                ? String.join(", ", req.requiredSkills()) : "not specified";
        int remaining = req.quantityNeeded() - req.quantityFulfilled();

        return """
                You are a humanitarian deployment advisor for AllForAll. Produce a FAST, SCANNABLE bullet-point \
                brief for a volunteer deciding whether to apply — not prose. Readable in 15 seconds.

                === HELP REQUEST DATA ===
                Title:           %s
                Description:     %s
                Category:        %s
                Urgency:         %s
                Location:        %s
                Required skills: %s
                Positions:       %d needed, %d filled, %d still open
                Crisis:          %s (%s)

                === YOUR TASK ===
                For each of the 5 sections below, write 2-3 short bullet points. Each bullet: under 14 words, \
                a plain factual statement, no trailing punctuation, no filler words.

                1. roleOverview — what this role involves day-to-day
                2. skillsRequired — specific sub-skills/certifications, beyond the listed tags
                3. fieldConditions — climate, security, infrastructure to expect (be honest)
                4. howToPrepare — concrete steps before applying/deploying
                5. impact — specific difference filling this role makes

                Respond ONLY with a valid JSON object — no markdown fences, no preamble:
                {
                  "roleOverview": ["...", "..."],
                  "skillsRequired": ["...", "..."],
                  "fieldConditions": ["...", "..."],
                  "howToPrepare": ["...", "..."],
                  "impact": ["...", "..."]
                }
                """.formatted(
                req.title(),
                req.description() != null && !req.description().isBlank() ? req.description() : "—",
                req.category(),
                req.urgency(),
                req.location() != null && !req.location().isBlank() ? req.location() : "unknown",
                skills,
                req.quantityNeeded(), req.quantityFulfilled(), remaining,
                req.crisisName() != null ? req.crisisName() : "—",
                req.crisisType() != null ? req.crisisType() : "—");
    }

    // ── Crisis event analysis ─────────────────────────────────────────────────

    public AiCrisisAnalysis analyze(String headline, String description, String sourceUrl) {
        if (available) {
            try {
                MessageCreateParams params = MessageCreateParams.builder()
                        .model(Model.of("claude-opus-4-8"))
                        .maxTokens(1024L)
                        .addUserMessage(buildPrompt(headline, description, sourceUrl))
                        .build();

                Message response = client.messages().create(params);
                String text = response.content().stream()
                        .flatMap(block -> block.text().stream())
                        .map(tb -> tb.text())
                        .collect(Collectors.joining());

                return objectMapper.readValue(extractJson(text), AiCrisisAnalysis.class);
            } catch (Exception e) {
                log.warn("AI analysis failed for '{}': {} — falling back to keyword analysis", headline, e.getMessage());
            }
        }
        return keywordFallback(headline, description);
    }

    // ── keyword fallback (no Claude credits required) ────────────────────────

    private AiCrisisAnalysis keywordFallback(String headline, String description) {
        String combined = (headline + " " + (description != null ? description : "")).toLowerCase(Locale.ROOT);

        String crisisType = detectType(combined);
        if (crisisType == null) return notCrisis();

        String severity = detectSeverity(combined);
        String location = extractLocation(headline);
        List<String> resources = resourcesFor(crisisType);
        List<String> skills = skillsFor(crisisType);
        List<String> professions = professionsFor(crisisType);
        int affected = estimateAffected(combined);
        String summary = headline + (location != null ? " — " + location : "") + ". " +
                "Coordinated humanitarian response needed.";

        return new AiCrisisAnalysis(true, crisisType, severity, location,
                resources, skills, professions, affected, summary);
    }

    private String detectType(String text) {
        if (text.matches(".*\\b(earthquake|seismic|tremor|magnitude|quake)\\b.*")) return "NATURAL_DISASTER";
        if (text.matches(".*\\b(hurricane|cyclone|typhoon|flood|tsunami|wildfire|forest fire|eruption|volcano|drought|landslide|tornado)\\b.*")) return "NATURAL_DISASTER";
        if (text.matches(".*\\b(war|conflict|airstrike|bombing|shelling|militia|insurgent|siege|refugee|displacement)\\b.*")) return "WAR";
        if (text.matches(".*\\b(cholera|ebola|dengue|malaria|epidemic|pandemic|outbreak|disease)\\b.*")) return "DISEASE_OUTBREAK";
        if (text.matches(".*\\b(famine|hunger|malnutrition|food insecurity|starvation)\\b.*")) return "FAMINE";
        if (text.matches(".*\\b(emergency|disaster|crisis|humanitarian|evacuation|survivors|casualties|rescue|relief)\\b.*")) return "OTHER";
        return null;
    }

    private String detectSeverity(String text) {
        if (text.matches(".*\\b(magnitude [7-9]|m7|m8|m9|category [4-5]|major|devastating|catastrophic|mass casualt|thousands dead|hundreds dead)\\b.*")) return "CRITICAL";
        if (text.matches(".*\\b(magnitude [5-6]|m5|m6|category [2-3]|severe|significant|widespread|large.scale)\\b.*")) return "HIGH";
        if (text.matches(".*\\b(moderate|category 1|limited|localized|minor earthquake)\\b.*")) return "MODERATE";
        return "HIGH";
    }

    private String extractLocation(String headline) {
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("\\bin\\s+([A-Z][a-zA-Z ,]+?)(?:\\s*[\\-–(]|$)")
                .matcher(headline);
        return m.find() ? m.group(1).trim() : null;
    }

    private List<String> resourcesFor(String type) {
        return switch (type) {
            case "NATURAL_DISASTER" -> List.of("MEDICAL_EQUIPMENT", "MEDICINE", "FOOD", "WATER", "SHELTER", "HEAVY_MACHINERY");
            case "WAR" -> List.of("MEDICINE", "FOOD", "SHELTER", "COMMUNICATION_GEAR");
            case "DISEASE_OUTBREAK" -> List.of("MEDICINE", "MEDICAL_EQUIPMENT", "PROTECTIVE_GEAR", "WATER");
            case "FAMINE" -> List.of("FOOD", "WATER", "MEDICINE");
            default -> List.of("FOOD", "MEDICINE", "SHELTER");
        };
    }

    private List<String> skillsFor(String type) {
        return switch (type) {
            case "NATURAL_DISASTER" -> List.of("MEDICAL", "RESCUE", "CONSTRUCTION", "LOGISTICS");
            case "WAR" -> List.of("MEDICAL", "PSYCHOSOCIAL", "LOGISTICS");
            case "DISEASE_OUTBREAK" -> List.of("MEDICAL", "WATER_SANITATION", "LOGISTICS");
            case "FAMINE" -> List.of("FOOD", "LOGISTICS", "MEDICAL");
            default -> List.of("MEDICAL", "LOGISTICS");
        };
    }

    private List<String> professionsFor(String type) {
        return switch (type) {
            case "NATURAL_DISASTER" -> List.of("Search & Rescue Teams", "Emergency Doctors", "Civil Engineers", "Logistics Coordinators");
            case "WAR" -> List.of("Field Medics", "Trauma Surgeons", "Mental Health Counselors");
            case "DISEASE_OUTBREAK" -> List.of("Epidemiologists", "Doctors", "Nurses", "Water Sanitation Experts");
            case "FAMINE" -> List.of("Nutritionists", "Food Distribution Specialists", "Doctors");
            default -> List.of("Emergency Responders", "Medical Staff");
        };
    }

    private int estimateAffected(String text) {
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("(\\d[\\d,]+)\\s*(thousand|million)?\\s*(people|persons|affected|displaced|dead|killed)?")
                .matcher(text);
        if (m.find()) {
            try {
                int base = Integer.parseInt(m.group(1).replace(",", ""));
                String unit = m.group(2);
                if ("million".equals(unit)) return base * 1_000_000;
                if ("thousand".equals(unit)) return base * 1_000;
                return base;
            } catch (NumberFormatException ignored) {}
        }
        return 0;
    }

    private AiCrisisAnalysis notCrisis() {
        return new AiCrisisAnalysis(false, null, null, null,
                List.of(), List.of(), List.of(), 0, null);
    }

    // ── Claude prompt ─────────────────────────────────────────────────────────

    private String buildPrompt(String headline, String description, String sourceUrl) {
        return """
                Analyze this news article and determine if it describes a crisis or humanitarian emergency \
                that needs coordinated response (volunteers, resources, donations).

                Headline: %s
                Description: %s
                Source: %s

                Respond ONLY with a JSON object — no markdown, no explanation:
                {
                  "isCrisis": true or false,
                  "crisisType": "NATURAL_DISASTER" | "WAR" | "POLITICAL_INSTABILITY" | "DISEASE_OUTBREAK" | "FAMINE" | "OTHER" | null,
                  "severity": "LOW" | "MODERATE" | "HIGH" | "CRITICAL" | null,
                  "location": "country or region, or null",
                  "resourcesNeeded": ["MEDICAL_EQUIPMENT","MEDICINE","FOOD","SHELTER","WATER","VEHICLE","POWER_GENERATOR","COMMUNICATION_GEAR","PROTECTIVE_GEAR","TOOLS","HEAVY_MACHINERY","OTHER"],
                  "skillsNeeded": ["MEDICAL","RESCUE","CONSTRUCTION","FIREFIGHTING","LOGISTICS","WATER_SANITATION","FOOD","SHELTER","POWER_ENERGY","COMMUNICATIONS","PSYCHOSOCIAL","OTHER"],
                  "professionsNeeded": ["human-readable profession names, e.g. Doctors, Search & Rescue Teams"],
                  "estimatedAffected": 0,
                  "briefSummary": "1-2 sentences on the crisis and most urgent needs"
                }

                Only include resource/skill types that are genuinely needed. \
                If isCrisis is false, use null/empty for all other fields.
                """.formatted(headline, description != null ? description : "", sourceUrl);
    }

    private String extractJson(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        return (start >= 0 && end > start) ? text.substring(start, end + 1) : text;
    }
}
