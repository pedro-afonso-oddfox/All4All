package org.all4all.service;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.Model;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityNotFoundException;
import org.all4all.domain.Crisis;
import org.all4all.dto.CrisisContactDtos.ContactOrganization;
import org.all4all.dto.CrisisContactDtos.CrisisContacts;
import org.all4all.repository.CrisisRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class CrisisContactService {

    private static final Logger log = LoggerFactory.getLogger(CrisisContactService.class);

    /** Always-active organisations offered when a crisis has no contacts of its own
     *  (same list as frontend/lib/crisis-contacts.ts). Lower case. */
    static final Set<String> GLOBAL_CONTACT_EMAILS = Set.of(
            "ochagva@un.org", "secretariat@ifrc.org", "inf@who.int", "unhcrwashington@unhcr.org");

    private final CrisisRepository crisisRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final TtlCache<Long, CrisisContacts> cache = new TtlCache<>(java.time.Duration.ofHours(6).toMillis());
    private AnthropicClient client;
    private boolean available = false;

    public CrisisContactService(
            CrisisRepository crisisRepository,
            ObjectMapper objectMapper,
            @Value("${allforall.anthropic.api-key:}") String configuredKey) {
        this.crisisRepository = crisisRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();

        String apiKey = (configuredKey != null && !configuredKey.isBlank())
                ? configuredKey : System.getenv("ANTHROPIC_API_KEY");
        if (apiKey != null && !apiKey.isBlank()) {
            try {
                this.client = AnthropicOkHttpClient.builder().apiKey(apiKey).build();
                this.available = true;
                log.info("AI crisis contact service ready");
            } catch (Exception e) {
                log.warn("Failed to init Anthropic client for contacts: {}", e.getMessage());
            }
        }
    }

    public CrisisContacts getContacts(Long crisisId) {
        return cache.get(crisisId, () -> loadContacts(crisisId));
    }

    private CrisisContacts loadContacts(Long crisisId) {
        Crisis crisis = crisisRepository.findById(crisisId)
                .orElseThrow(() -> new EntityNotFoundException("Crisis not found: " + crisisId));

        List<ContactOrganization> orgs = new ArrayList<>();
        String coordinationNote = null;
        boolean aiPowered = false;

        // ── 1. Claude identifies the right organizations ───────────────────────
        if (available) {
            try {
                CrisisContacts aiResult = fetchWithClaude(crisis);
                orgs.addAll(aiResult.organizations());
                coordinationNote = aiResult.coordinationNote();
                aiPowered = true;
            } catch (Exception e) {
                log.warn("AI contact lookup failed for crisis {}: {} — using fallback", crisisId, e.getMessage());
            }
        }

        // ── 2. ReliefWeb: supplement with active orgs on the ground ───────────
        if (crisis.getLocation() != null) {
            try {
                List<ContactOrganization> live = fetchReliefWebOrgs(crisis);
                // Only add orgs not already returned by Claude (deduplicate by name)
                var existingNames = orgs.stream()
                        .map(o -> o.name().toLowerCase())
                        .collect(Collectors.toSet());
                live.stream()
                        .filter(o -> !existingNames.contains(o.name().toLowerCase()))
                        .forEach(orgs::add);
            } catch (Exception e) {
                log.warn("ReliefWeb lookup failed for crisis {}: {}", crisisId, e.getMessage());
            }
        }

        // ── 3. Static fallback if both failed ─────────────────────────────────
        if (orgs.isEmpty()) {
            orgs = staticFallback(crisis);
            coordinationNote = "Contact OCHA and your regional Red Cross / Red Crescent society " +
                    "as first points of coordination for any humanitarian response.";
        }

        return new CrisisContacts(orgs, coordinationNote, aiPowered);
    }

    // ── Claude ────────────────────────────────────────────────────────────────

    private CrisisContacts fetchWithClaude(Crisis crisis) throws Exception {
        String prompt = buildPrompt(crisis);

        MessageCreateParams params = MessageCreateParams.builder()
                .model(Model.of("claude-haiku-4-5-20251001"))
                .maxTokens(1024L)
                .addUserMessage(prompt)
                .build();

        Message response = client.messages().create(params);
        String text = response.content().stream()
                .flatMap(block -> block.text().stream())
                .map(tb -> tb.text())
                .collect(Collectors.joining());

        JsonNode root = objectMapper.readTree(extractJson(text));
        List<ContactOrganization> orgs = new ArrayList<>();
        JsonNode orgsNode = root.path("organizations");
        if (orgsNode.isArray()) {
            for (JsonNode n : orgsNode) {
                orgs.add(new ContactOrganization(
                        n.path("name").asText(null),
                        n.path("type").asText("INTERNATIONAL_NGO"),
                        n.path("role").asText(null),
                        n.path("website").asText(null),
                        nullIfEmpty(n.path("email").asText(null)),
                        nullIfEmpty(n.path("phone").asText(null)),
                        n.path("relevance").asText(null)));
            }
        }
        String note = root.path("coordinationNote").asText(null);
        return new CrisisContacts(orgs, note, true);
    }

    private String buildPrompt(Crisis crisis) {
        return """
                You are a humanitarian coordination expert. Identify the most important organizations \
                to contact when coordinating a response to this crisis.

                Crisis name: %s
                Location: %s
                Type: %s
                Severity: %s
                Description: %s

                Return 4-6 organizations covering:
                - The relevant UN agency (OCHA, UNICEF, WHO, WFP, UNHCR — pick the most relevant for this crisis type)
                - The IFRC/Red Cross national society for this country
                - 2-3 major operational INGOs known for this crisis type and region (e.g. MSF, IRC, NRC, CARE, Oxfam, Save the Children, World Vision)

                Use only real, accurate website URLs. Use null for email/phone if not publicly known. \
                Be specific to the location and crisis type.

                Respond ONLY with valid JSON, no markdown:
                {
                  "organizations": [
                    {
                      "name": "string",
                      "type": "UN_AGENCY | NATIONAL_SOCIETY | INTERNATIONAL_NGO | GOVERNMENT_CLUSTER",
                      "role": "brief role (e.g. Health Cluster Lead, Primary first responder)",
                      "website": "https://...",
                      "email": "contact@... or null",
                      "phone": "+1234... or null",
                      "relevance": "one sentence: why this org is key for THIS specific crisis"
                    }
                  ],
                  "coordinationNote": "1-2 sentences on the overall coordination structure for this crisis"
                }
                """.formatted(
                crisis.getName(),
                crisis.getLocation() != null ? crisis.getLocation() : "Unknown",
                crisis.getType().name(),
                crisis.getSeverity().name(),
                crisis.getDescription() != null ? crisis.getDescription() : "No description available");
    }

    // ── ReliefWeb ────────────────────────────────────────────────────────────

    private List<ContactOrganization> fetchReliefWebOrgs(Crisis crisis) throws Exception {
        String country = extractCountry(crisis.getLocation());
        String url = "https://api.reliefweb.int/v1/organizations?appname=1forallfor1&limit=3"
                + "&filter%5Bfield%5D%5Bcountry%5D=" + java.net.URLEncoder.encode(country, "UTF-8")
                + "&fields%5Binclude%5D%5B%5D=name&fields%5Binclude%5D%5B%5D=url&fields%5Binclude%5D%5B%5D=type";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(8))
                .GET()
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) return List.of();

        JsonNode root = objectMapper.readTree(response.body());
        List<ContactOrganization> orgs = new ArrayList<>();
        JsonNode data = root.path("data");
        if (data.isArray()) {
            for (JsonNode item : data) {
                JsonNode fields = item.path("fields");
                String type = "INTERNATIONAL_NGO";
                JsonNode typeNode = fields.path("type");
                if (typeNode.isArray() && typeNode.size() > 0) {
                    String typeName = typeNode.get(0).path("name").asText("");
                    if (typeName.contains("United Nations")) type = "UN_AGENCY";
                    else if (typeName.contains("Red Cross") || typeName.contains("Red Crescent")) type = "NATIONAL_SOCIETY";
                    else if (typeName.contains("Government")) type = "GOVERNMENT_CLUSTER";
                }
                orgs.add(new ContactOrganization(
                        fields.path("name").asText(),
                        type,
                        "Active in " + country,
                        nullIfEmpty(fields.path("url").asText(null)),
                        null, null,
                        "Currently active in " + country + " per ReliefWeb"));
            }
        }
        return orgs;
    }

    // ── static fallback ───────────────────────────────────────────────────────

    private List<ContactOrganization> staticFallback(Crisis crisis) {
        List<ContactOrganization> orgs = new ArrayList<>();
        orgs.add(new ContactOrganization(
                "OCHA (UN Office for the Coordination of Humanitarian Affairs)",
                "UN_AGENCY", "Overall humanitarian coordination",
                "https://www.unocha.org", "ochagva@un.org", null,
                "OCHA coordinates the global humanitarian response and is always the first UN point of contact."));
        orgs.add(new ContactOrganization(
                "IFRC — International Federation of Red Cross and Red Crescent Societies",
                "NATIONAL_SOCIETY", "Primary first responder via national society",
                "https://www.ifrc.org", "secretariat@ifrc.org", "+41 22 730 4222",
                "IFRC coordinates national Red Cross/Red Crescent societies present in virtually every country."));

        switch (crisis.getType()) {
            case DISEASE_OUTBREAK -> orgs.add(new ContactOrganization(
                    "WHO (World Health Organization)", "UN_AGENCY", "Health Cluster Lead",
                    "https://www.who.int", "inf@who.int", "+41 22 791 2111",
                    "WHO leads the health cluster and coordinates medical response in disease outbreaks."));
            case FAMINE -> orgs.add(new ContactOrganization(
                    "WFP (World Food Programme)", "UN_AGENCY", "Food Security Cluster Lead",
                    "https://www.wfp.org", null, null,
                    "WFP leads the food security cluster and is the primary organization for famine response."));
            case WAR -> orgs.add(new ContactOrganization(
                    "UNHCR (UN Refugee Agency)", "UN_AGENCY", "Protection Cluster Lead",
                    "https://www.unhcr.org", "unhcrwashington@unhcr.org", null,
                    "UNHCR leads protection for displaced populations and refugees in conflict situations."));
            default -> orgs.add(new ContactOrganization(
                    "UNICEF", "UN_AGENCY", "Child Protection & WASH Cluster",
                    "https://www.unicef.org", null, null,
                    "UNICEF leads child protection and WASH clusters, active in virtually all crisis types."));
        }
        return orgs;
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    private String extractCountry(String location) {
        if (location == null) return "";
        String[] parts = location.split(",");
        return parts[parts.length - 1].trim();
    }

    private String extractJson(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        return (start >= 0 && end > start) ? text.substring(start, end + 1) : text;
    }

    private String nullIfEmpty(String s) {
        return (s == null || s.isBlank() || s.equals("null")) ? null : s;
    }
}
