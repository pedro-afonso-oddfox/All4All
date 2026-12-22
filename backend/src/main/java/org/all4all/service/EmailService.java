package org.all4all.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.all4all.domain.Application;
import org.all4all.domain.Crisis;
import org.all4all.domain.Donation;
import org.all4all.domain.User;
import org.all4all.dto.CrisisContactDtos.ContactOrganization;
import org.all4all.dto.CrisisContactDtos.CrisisContacts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final CrisisContactService contactService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;
    private final String fromAddress;
    private final String replyToAddress;
    private final String devRecipient;
    private final String frontendUrl;
    private final boolean available;

    public EmailService(
            CrisisContactService contactService,
            ObjectMapper objectMapper,
            @Value("${allforall.resend.api-key:}") String configuredKey,
            @Value("${allforall.email.from:notifications@allforall.help}") String fromAddress,
            @Value("${allforall.email.reply-to:}") String replyToAddress,
            @Value("${allforall.email.dev-recipient:}") String devRecipient,
            @Value("${allforall.app.frontend-url:https://allforall.help}") String frontendUrl) {
        this.contactService = contactService;
        this.objectMapper = objectMapper;
        this.fromAddress = fromAddress;
        this.replyToAddress = replyToAddress != null && !replyToAddress.isBlank() ? replyToAddress : null;
        this.devRecipient = devRecipient != null && !devRecipient.isBlank() ? devRecipient : null;
        this.frontendUrl = frontendUrl != null && !frontendUrl.isBlank() ? frontendUrl : "https://allforall.help";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();

        String key = (configuredKey != null && !configuredKey.isBlank())
                ? configuredKey : System.getenv("RESEND_API_KEY");
        this.apiKey = key;
        this.available = key != null && !key.isBlank();

        if (available && this.devRecipient != null)
            log.info("Email service ready (DEV — all emails → {})", this.devRecipient);
        else if (available)
            log.info("Email service ready — from: {}", fromAddress);
        else
            log.warn("Email service disabled — set RESEND_API_KEY to enable notifications");
    }

    /**
     * Offers are emailed to real organisations with the user's address as contact, so that address
     * must be proven first. Skipped while email is not configured, since nobody could verify then.
     */
    public void requireVerifiedSender(User user) {
        if (available && !user.isEmailVerified()) {
            throw new IllegalStateException(
                    "Please confirm your email address first — use the link we sent you when you joined.");
        }
    }

    // ── Public API ─────────────────────────────────────────────────────────────

    /**
     * @param crisis           must be initialized (loaded while a JPA transaction is open)
     * @param selectedOrgEmails emails the user chose to notify; null/empty = notify all with emails
     */
    public void notifyOrgsOfApplication(Application app, User applicantUser, Crisis crisis,
                                        List<String> selectedOrgEmails) {
        if (!available || crisis == null) return;

        String crisisName     = crisis.getName();
        String crisisType     = crisis.getType().name();
        String crisisSeverity = crisis.getSeverity().name();
        String crisisLocation = crisis.getLocation();
        Long   crisisId       = crisis.getId();

        var hr = app.getHelpRequest();
        String hrTitle        = hr.getTitle();
        String hrCategory     = hr.getCategory().name();
        String hrUrgency      = hr.getUrgency().name();
        String hrDescription  = hr.getDescription();
        String hrSkills       = hr.getRequiredSkills().isEmpty() ? null : String.join(", ", hr.getRequiredSkills());

        var p = app.getProvider();
        String providerName   = p.getDisplayName();
        int    capacity       = app.getProposedCapacity();
        String message        = app.getMessage();
        String providerSkills = p.getSkills().isEmpty() ? null : String.join(", ", p.getSkills());

        String userEmail = applicantUser.getEmail();
        String userName  = applicantUser.getFullName();

        Thread.ofVirtual().start(() -> {
            try {
                CrisisContacts contacts = contactService.getContacts(crisisId);

                List<String> orgRecipients;
                if (selectedOrgEmails != null && !selectedOrgEmails.isEmpty()) {
                    orgRecipients = selectedRecipients(contacts, selectedOrgEmails);
                } else {
                    orgRecipients = recipientsFor(contacts);
                }

                Set<String> notifiedEmails = new HashSet<>(orgRecipients);

                if (!orgRecipients.isEmpty()) {
                    String orgSubject = "New volunteer offer for %s — %s".formatted(crisisName, hrTitle);
                    String orgHtml    = buildApplicationOrgHtml(crisisName, crisisType, crisisSeverity,
                            crisisLocation, hrTitle, hrCategory, hrUrgency, hrDescription, hrSkills,
                            providerName, capacity, message, providerSkills, userEmail);
                    orgRecipients.forEach(to -> send(to, orgSubject, orgHtml));
                }

                String receiptSubject = "Thank you, %s — your help for \"%s\" is confirmed ✓".formatted(userName, hrTitle);
                String receiptHtml    = buildApplicationReceiptHtml(userName, crisisName, crisisLocation,
                        hrTitle, hrCategory, hrUrgency, hrDescription, capacity, message, providerSkills,
                        contacts, notifiedEmails);
                send(userRecipient(userEmail), receiptSubject, receiptHtml);

            } catch (Exception e) {
                log.warn("Application notification failed (crisis {}): {}", crisisId, e.getMessage());
            }
        });
    }

    public void notifyOrgsOfDonation(Donation donation, Crisis crisis, User donor) {
        if (!available || crisis == null) return;

        String crisisName     = crisis.getName();
        String crisisLocation = crisis.getLocation();
        Long   crisisId       = crisis.getId();
        String offer          = describeOffer(donation);
        String donationType   = donation.getType().name();
        String note           = donation.getNote();
        String donorEmail     = donor.getEmail();
        String donorName      = donor.getFullName();

        Thread.ofVirtual().start(() -> {
            try {
                CrisisContacts contacts = contactService.getContacts(crisisId);

                String orgSubject = "New donation pledged for %s".formatted(crisisName);
                String orgHtml    = buildDonationOrgHtml(crisisName, crisisLocation, offer,
                        donationType, note, donorName, donorEmail);
                recipientsFor(contacts).forEach(to -> send(to, orgSubject, orgHtml));

                String receiptSubject = "Your donation for \"%s\" was received".formatted(crisisName);
                String receiptHtml    = buildDonationReceiptHtml(donorName, crisisName, crisisLocation,
                        offer, note, contacts);
                send(userRecipient(donorEmail), receiptSubject, receiptHtml);

            } catch (Exception e) {
                log.warn("Donation notification failed (crisis {}): {}", crisisId, e.getMessage());
            }
        });
    }

    public void notifyOrgsOfVolunteerOffer(
            Long crisisId, String crisisName, String crisisType, String crisisSeverity, String crisisLocation,
            String volunteerName, String volunteerEmail,
            String message, List<String> skills, int capacity,
            List<String> selectedOrgEmails) {
        if (!available) return;

        Thread.ofVirtual().start(() -> {
            try {
                List<String> orgRecipients = (selectedOrgEmails != null && !selectedOrgEmails.isEmpty())
                        ? selectedRecipients(crisisId != null ? contactService.getContacts(crisisId) : null, selectedOrgEmails)
                        : List.of();

                if (!orgRecipients.isEmpty()) {
                    String orgSubject = "Volunteer offer for %s".formatted(crisisName);
                    String orgHtml    = buildVolunteerOrgHtml(crisisName, crisisType, crisisSeverity,
                            crisisLocation, volunteerName, volunteerEmail, message, skills, capacity);
                    orgRecipients.forEach(to -> send(to, orgSubject, orgHtml));
                }

                String receiptSubject = "Thank you, %s — your offer for \"%s\" is confirmed 🌍".formatted(volunteerName, crisisName);
                String receiptHtml    = buildVolunteerReceiptHtml(volunteerName, crisisName,
                        crisisLocation, message, skills, capacity, orgRecipients);
                send(userRecipient(volunteerEmail), receiptSubject, receiptHtml);

            } catch (Exception e) {
                log.warn("Volunteer offer notification failed: {}", e.getMessage());
            }
        });
    }

    // ── Routing ────────────────────────────────────────────────────────────────

    private List<String> recipientsFor(CrisisContacts contacts) {
        if (devRecipient != null) return List.of(devRecipient);
        return contacts.organizations().stream()
                .map(ContactOrganization::email)
                .filter(e -> e != null && !e.isBlank())
                .distinct()
                .toList();
    }

    /**
     * Keeps only the chosen addresses that belong to organisations we list. Without this check any
     * account could use our domain to email strangers. If the crisis contacts were refreshed since
     * the user picked, none may match: fall back to the current contacts so the offer still arrives.
     */
    private List<String> selectedRecipients(CrisisContacts contacts, List<String> selected) {
        if (devRecipient != null) return List.of(devRecipient);
        List<String> listed = contacts != null ? recipientsFor(contacts) : List.of();
        Set<String> allowed = new HashSet<>(CrisisContactService.GLOBAL_CONTACT_EMAILS);
        listed.forEach(e -> allowed.add(e.toLowerCase(Locale.ROOT)));
        List<String> valid = selected.stream()
                .filter(e -> e != null && allowed.contains(e.toLowerCase(Locale.ROOT)))
                .distinct()
                .toList();
        return valid.isEmpty() ? listed : valid;
    }

    private String userRecipient(String realEmail) {
        return devRecipient != null ? devRecipient : realEmail;
    }

    // ── Low-level send ─────────────────────────────────────────────────────────

    private void send(String to, String subject, String html) {
        try {
            Map<String, Object> payload = new java.util.HashMap<>(Map.of(
                    "from", fromAddress,
                    "to", List.of(to),
                    "subject", subject,
                    "html", html,
                    "text", toPlainText(html)));
            if (replyToAddress != null) payload.put("reply_to", List.of(replyToAddress));
            String body = objectMapper.writeValueAsString(payload);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                log.info("Email sent");
            } else {
                log.warn("Resend returned {}: {}", res.statusCode(), res.body());
            }
        } catch (Exception e) {
            log.warn("Failed to send email: {}", e.getMessage());
        }
    }

    // ── Shared email structure ─────────────────────────────────────────────────

    /** AllForAll visual identity stamp — a plain &lt;img&gt; (not inline SVG) since many email
     *  clients, especially Outlook's Word rendering engine, don't render inline SVG at all. */
    private String logoStamp() {
        return """
                <div style="text-align:center;padding:28px 24px 18px;background:#ffffff;border-bottom:1px solid #f0f0f0">
                  <img src="%s/logo-globe.png" width="44" height="44" alt="AllForAll"
                       style="display:inline-block;vertical-align:middle;border:0" />
                  <span style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:900;color:#0D9488;vertical-align:middle;margin-left:10px">All</span><span style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:900;color:#F97316;vertical-align:middle">For</span><span style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:900;color:#0D9488;vertical-align:middle">All</span>
                  <p style="margin:6px 0 0;font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif">Humanitarian Crisis Coordination</p>
                </div>
                """.formatted(frontendUrl);
    }

    /** Static (non-animated) recreation of Logo.tsx's BadgeLogo — the actual site logo used for
     *  the footer watermark — as inline SVG, since email clients can't run the live animated
     *  React component. Encoded as a base64 data URI so it can be used as a CSS background-image
     *  (see legalFooter() for why not a plain &lt;img&gt;/position:absolute). Pre-rotated and
     *  faded in the SVG itself, since CSS opacity/transform on the container would also affect
     *  the footer text sitting on top of it. */
    private String watermarkDataUri() {
        String svg = """
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
                  <g opacity="0.15" transform="rotate(18 80 80)">
                    <circle cx="80" cy="80" r="73" fill="none" stroke="#0D9488" stroke-width="1"/>
                    <circle cx="80" cy="80" r="50" fill="none" stroke="#0D9488" stroke-width="1.8"/>
                    <ellipse cx="80" cy="80" rx="47" ry="13" fill="none" stroke="#0D9488" stroke-width="1.2"/>
                    <ellipse cx="80" cy="80" rx="47" ry="47" fill="none" stroke="#0D9488" stroke-width="1.8"/>
                    <ellipse cx="80" cy="80" rx="18" ry="47" fill="none" stroke="#F97316" stroke-width="1.8"/>
                    <line x1="80" y1="30" x2="130" y2="80" stroke="#F97316" stroke-width="1.4"/>
                    <line x1="130" y1="80" x2="80" y2="130" stroke="#F97316" stroke-width="1.4"/>
                    <line x1="80" y1="130" x2="30" y2="80" stroke="#F97316" stroke-width="1.4"/>
                    <line x1="30" y1="80" x2="80" y2="30" stroke="#F97316" stroke-width="1.4"/>
                    <circle cx="80" cy="30" r="6" fill="#0D9488"/>
                    <circle cx="130" cy="80" r="6" fill="#F97316"/>
                    <circle cx="80" cy="130" r="6" fill="#0D9488"/>
                    <circle cx="30" cy="80" r="6" fill="#F97316"/>
                    <circle cx="80" cy="80" r="4" fill="#0D9488"/>
                  </g>
                </svg>
                """;
        return "data:image/svg+xml;base64," + Base64.getEncoder().encodeToString(svg.getBytes(StandardCharsets.UTF_8));
    }

    /** Standard legal footer appended to every outgoing email — a faint corner watermark of the
     *  logo sits behind the text via CSS background-image (mirrors the site footer's background
     *  badge). Deliberately NOT position:absolute — Gmail and several other clients strip that
     *  property, which dropped the image into normal flow as its own block above the text instead
     *  of behind it. background-image is inherently "behind" the content with no such risk. */
    private String legalFooter(String transactionalNote) {
        return "<div style=\"padding:18px 28px;background-color:#f9fafb;background-image:url('" + watermarkDataUri() + "');"
             + "background-repeat:no-repeat;background-position:right -60px bottom -60px;background-size:390px 390px;"
             + "border-top:1px solid #e5e7eb\">"
             + "<p style=\"margin:0 0 6px;font-size:11px;color:#9ca3af;font-family:Arial,sans-serif;line-height:1.5\">"
             + esc(transactionalNote) + "</p>"
             + "<p style=\"margin:0;font-size:11px;font-family:Arial,sans-serif\">"
             + "<span style=\"color:#9ca3af\">&copy; 2026 <strong style=\"color:#6b7280\">AllForAll</strong> &mdash;</span> "
             + "<a href=\"https://allforall.help\" style=\"color:#0D9488;text-decoration:none\">allforall.help</a>"
             + " &nbsp;&middot;&nbsp; "
             + "<a href=\"https://allforall.help/privacy\" style=\"color:#0D9488;text-decoration:none\">Privacy Policy</a>"
             + " &nbsp;&middot;&nbsp; "
             + "<a href=\"https://allforall.help/terms\" style=\"color:#0D9488;text-decoration:none\">Terms of Use</a>"
             + " &nbsp;&middot;&nbsp; "
             + "<a href=\"mailto:talktous@allforall.help\" style=\"color:#0D9488;text-decoration:none\">talktous@allforall.help</a>"
             + "</p></div>";
    }

    /**
     * Wraps body HTML in the full branded email shell: logo stamp → title bar → body → legal footer.
     *
     * @param titleIcon   emoji or short symbol shown before the title (e.g. "💚")
     * @param title       email title text
     * @param titleBg     CSS hex color for the title bar background (e.g. "#0D9488")
     * @param body        pre-built inner HTML
     * @param footerNote  short transactional notice for the legal footer
     */
    private String emailShell(String titleIcon, String title, String titleBg, String body, String footerNote) {
        return "<div style=\"background:#f3f4f6;padding:20px;font-family:Arial,Helvetica,sans-serif\">"
             + "<div style=\"max-width:600px;margin:0 auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.09)\">"
             + logoStamp()
             + "<div style=\"background:" + titleBg + ";padding:18px 28px\">"
             + "<h1 style=\"color:white;margin:0;font-size:18px;font-weight:700;font-family:Arial,sans-serif\">"
             + titleIcon + " " + esc(title) + "</h1>"
             + "</div>"
             + "<div style=\"padding:28px\">" + body + "</div>"
             + legalFooter(footerNote)
             + "</div></div>";
    }

    // ── Org notification templates ─────────────────────────────────────────────

    private String buildApplicationOrgHtml(
            String crisisName, String crisisType, String crisisSeverity, String crisisLocation,
            String hrTitle, String hrCategory, String hrUrgency, String hrDescription, String hrSkills,
            String providerName, int capacity, String message, String providerSkills, String userEmail) {

        String body = "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">"
                + "A volunteer has offered to help with the <strong>" + esc(crisisName) + "</strong> crisis "
                + "through the AllForAll humanitarian aid platform.</p>"

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Crisis</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(crisisName) + "</strong>"
                + " &middot; " + esc(crisisType) + " &middot; " + esc(crisisSeverity) + " severity</p>"
                + (crisisLocation != null ? "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">&#128205; " + esc(crisisLocation) + "</p>" : "")

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Help Requested</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(hrTitle) + "</strong></p>"
                + "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Category: " + esc(hrCategory) + " &nbsp;&middot;&nbsp; Urgency: " + esc(hrUrgency) + "</p>"
                + (hrDescription != null ? "<p style=\"margin:8px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">" + esc(hrDescription) + "</p>" : "")
                + (hrSkills != null ? "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Skills needed: " + esc(hrSkills) + "</p>" : "")

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Volunteer</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(providerName) + "</strong> &mdash; capacity: " + capacity + " person-days</p>"
                + (message != null ? "<p style=\"margin:8px 0;font-size:13px;color:#374151;font-style:italic;font-family:Arial,sans-serif\">\"" + esc(message) + "\"</p>" : "")
                + (providerSkills != null ? "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Skills: " + esc(providerSkills) + "</p>" : "")
                + "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Contact: <a href=\"mailto:" + esc(userEmail) + "\" style=\"color:#0D9488\">" + esc(userEmail) + "</a></p>";

        return emailShell("🌍", "New Volunteer Offer — " + crisisName, "#0f766e", body,
                "This notification was sent automatically because a volunteer applied through AllForAll. Reply or contact the volunteer directly.");
    }

    private String buildDonationOrgHtml(String crisisName, String crisisLocation,
            String offer, String donationType, String note, String donorName, String donorEmail) {

        String body = "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">"
                + "A donor has pledged support for the <strong>" + esc(crisisName) + "</strong> crisis "
                + "through the AllForAll humanitarian aid platform.</p>"

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Crisis</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(crisisName) + "</strong></p>"
                + (crisisLocation != null ? "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">&#128205; " + esc(crisisLocation) + "</p>" : "")

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Donation</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(offer) + "</strong> (" + esc(donationType) + ")</p>"
                + (note != null ? "<p style=\"margin:8px 0;font-size:13px;color:#374151;font-style:italic;font-family:Arial,sans-serif\">\"" + esc(note) + "\"</p>" : "")
                + "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Donor: " + esc(donorName)
                + " &nbsp;&middot;&nbsp; <a href=\"mailto:" + esc(donorEmail) + "\" style=\"color:#d97706\">" + esc(donorEmail) + "</a></p>";

        return emailShell("💰", "Donation Pledged — " + crisisName, "#d97706", body,
                "This notification was sent automatically because a donor pledged support through AllForAll. Reply to coordinate receipt.");
    }

    private String buildVolunteerOrgHtml(
            String crisisName, String crisisType, String crisisSeverity, String crisisLocation,
            String volunteerName, String volunteerEmail,
            String message, List<String> skills, int capacity) {

        String skillsHtml = (skills != null && !skills.isEmpty())
                ? "<p style=\"margin:4px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Skills: <strong>" + esc(String.join(", ", skills)) + "</strong></p>"
                : "";

        String body = "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">"
                + "A volunteer is offering to help with the <strong>" + esc(crisisName) + "</strong> crisis.</p>"

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Crisis</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(crisisName) + "</strong></p>"
                + "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">"
                + esc(crisisType != null ? crisisType.replace("_", " ") : "") + " &middot; " + esc(crisisSeverity) + " severity"
                + (crisisLocation != null ? " &middot; &#128205; " + esc(crisisLocation) : "") + "</p>"

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Volunteer</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(volunteerName) + "</strong>"
                + " &nbsp;&middot;&nbsp; <a href=\"mailto:" + esc(volunteerEmail) + "\" style=\"color:#0f766e\">" + esc(volunteerEmail) + "</a></p>"
                + "<p style=\"margin:4px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Capacity: <strong>" + capacity + " person-days</strong></p>"
                + skillsHtml

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Message</h2>"
                + "<div style=\"background:#f9fafb;border-radius:6px;padding:12px;font-size:13px;color:#374151;font-family:Arial,sans-serif\">" + esc(message) + "</div>";

        return emailShell("🌍", "Volunteer Offer — " + crisisName, "#0f766e", body,
                "Sent via AllForAll humanitarian aid platform — allforall.help.");
    }

    // ── User receipt templates ─────────────────────────────────────────────────

    private String buildApplicationReceiptHtml(
            String userName, String crisisName, String crisisLocation,
            String hrTitle, String hrCategory, String hrUrgency, String hrDescription,
            int capacity, String message, String providerSkills,
            CrisisContacts contacts, Set<String> notifiedEmails) {

        String locationLine = crisisLocation != null
                ? "<p style=\"margin:0 0 4px;font-size:13px;color:#374151;font-family:Arial,sans-serif\">&#128205; " + esc(crisisLocation) + "</p>"
                : "";
        String descLine = hrDescription != null
                ? "<p style=\"margin:6px 0 4px;font-size:13px;color:#374151;font-family:Arial,sans-serif;line-height:1.5\">" + esc(hrDescription) + "</p>"
                : "";
        String msgBlock = message != null
                ? "<div style=\"margin-top:10px;padding:12px 14px;background:white;border-left:3px solid #0D9488;border-radius:4px\">"
                  + "<p style=\"margin:0;font-size:13px;color:#374151;font-style:italic;font-family:Arial,sans-serif\">\"" + esc(message) + "\"</p></div>"
                : "";
        String skillsLine = providerSkills != null
                ? "<p style=\"margin:6px 0 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Your skills: <strong>" + esc(providerSkills) + "</strong></p>"
                : "";

        String orgRows = contacts.organizations().stream()
                .map(org -> buildOrgRow(org, notifiedEmails))
                .reduce("", (a, b) -> a + b);
        String noEmailFallback = notifiedEmails.isEmpty()
                ? "<p style=\"font-size:13px;color:#6b7280;font-family:Arial,sans-serif\">No direct email addresses were available. You can reach the organizations above via their websites.</p>"
                : "";

        String body =
                "<p style=\"color:#374151;margin-top:0;font-size:16px;font-family:Arial,sans-serif\">Hi <strong>" + esc(userName) + "</strong>,</p>"

                + "<p style=\"color:#374151;font-size:15px;line-height:1.7;font-family:Arial,sans-serif\">"
                + "From the bottom of our hearts &mdash; <strong>thank you</strong>. 💚</p>"

                + "<p style=\"color:#374151;font-size:14px;line-height:1.7;font-family:Arial,sans-serif\">"
                + "What you just did is not a small thing. You saw a crisis unfolding and chose to step up. "
                + "That kind of solidarity is exactly what AllForAll was built to amplify. "
                + "People like you are the reason lives change.</p>"

                // — What you offered —
                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:24px 0 8px;font-family:Arial,sans-serif\">What you offered</h2>"
                + "<div style=\"background:#f0fdf9;border:1px solid #99f6e4;border-radius:10px;padding:16px 20px\">"
                + "<p style=\"margin:0 0 6px;font-size:15px;font-weight:700;color:#111827;font-family:Arial,sans-serif\">" + esc(hrTitle) + "</p>"
                + "<p style=\"margin:0 0 4px;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Crisis: <strong>" + esc(crisisName) + "</strong></p>"
                + locationLine
                + "<p style=\"margin:4px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Category: " + esc(hrCategory.replace("_", " ")) + " &nbsp;&middot;&nbsp; Urgency: " + esc(hrUrgency.replace("_", " ")) + "</p>"
                + "<p style=\"margin:4px 0;font-size:14px;font-weight:700;color:#0D9488;font-family:Arial,sans-serif\">Capacity offered: " + capacity + " person-days</p>"
                + descLine + msgBlock + skillsLine
                + "</div>"

                // — Organizations notified —
                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:24px 0 8px;font-family:Arial,sans-serif\">Organizations we notified on your behalf</h2>"
                + orgRows + noEmailFallback

                // — What happens next (amber highlight) —
                + "<div style=\"background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px 20px;margin-top:24px\">"
                + "<p style=\"margin:0 0 10px;font-size:14px;font-weight:700;color:#92400e;font-family:Arial,sans-serif\">🤝 What happens next?</p>"
                + "<p style=\"margin:0 0 8px;font-size:13px;color:#78350f;line-height:1.7;font-family:Arial,sans-serif\">"
                + "AllForAll's role is to make the connection &mdash; and we've done that. "
                + "From here, <strong>all logistics and coordination happen directly between you and the organizations above</strong>. "
                + "They will contact you with next steps, schedules, meeting points, and any specific field requirements.</p>"
                + "<p style=\"margin:0;font-size:13px;color:#78350f;font-family:Arial,sans-serif\">"
                + "You don't need to do anything else right now. Just keep an eye on your inbox — the teams on the ground will reach out soon.</p>"
                + "</div>"

                // — Motivating close —
                + "<div style=\"margin-top:28px;padding-top:20px;border-top:1px solid #f0f0f0;text-align:center\">"
                + "<p style=\"font-size:14px;color:#4b5563;line-height:1.8;font-family:Arial,sans-serif;font-style:italic\">"
                + "&ldquo;Every crisis is met because someone, somewhere, decided to help.&rdquo;<br>"
                + "<strong style=\"font-style:normal;color:#0D9488\">Thank you for being that person.</strong></p>"
                + "<p style=\"font-size:13px;color:#6b7280;margin-top:12px;font-family:Arial,sans-serif\">"
                + "With gratitude,<br><strong style=\"color:#0D9488\">The AllForAll Team 🌍</strong></p>"
                + "</div>";

        return emailShell("💚", "Your Help Is On Its Way!", "#0D9488", body,
                "This transactional email was sent because you submitted a volunteer application on AllForAll. "
                + "For questions contact the organization directly or email talktous@allforall.help.");
    }

    private String buildDonationReceiptHtml(String donorName, String crisisName, String crisisLocation,
            String offer, String note, CrisisContacts contacts) {
        Set<String> notifiedEmails = contacts.organizations().stream()
                .map(ContactOrganization::email)
                .filter(e -> e != null && !e.isBlank())
                .collect(java.util.stream.Collectors.toSet());
        String orgRows = contacts.organizations().stream()
                .map(org -> buildOrgRow(org, notifiedEmails))
                .reduce("", (a, b) -> a + b);
        String noEmailFallback = notifiedEmails.isEmpty()
                ? "<p style=\"font-size:13px;color:#6b7280;font-family:Arial,sans-serif\">No direct email addresses were available. You can reach the organizations above via their websites.</p>"
                : "";

        String body =
                "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">Hi <strong>" + esc(donorName) + "</strong>,</p>"
                + "<p style=\"color:#374151;font-family:Arial,sans-serif\">Thank you for your donation to the <strong>" + esc(crisisName) + "</strong> crisis. "
                + "It has been recorded and the relevant organizations have been notified.</p>"

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Your donation</h2>"
                + "<p style=\"margin:3px 0;font-family:Arial,sans-serif\"><strong>" + esc(offer) + "</strong></p>"
                + (crisisLocation != null ? "<p style=\"margin:3px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">&#128205; " + esc(crisisLocation) + "</p>" : "")
                + (note != null ? "<p style=\"margin:8px 0;font-size:13px;color:#374151;font-style:italic;font-family:Arial,sans-serif\">\"" + esc(note) + "\"</p>" : "")

                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px;font-family:Arial,sans-serif\">Organizations notified on your behalf</h2>"
                + orgRows + noEmailFallback

                + "<p style=\"font-size:13px;color:#6b7280;margin-top:16px;font-family:Arial,sans-serif\">"
                + "These organizations may contact you to arrange collection or transfer. Thank you for your generosity.</p>"

                + "<div style=\"margin-top:20px;padding:16px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px\">"
                + "<p style=\"margin:0;font-size:12px;color:#92400e;font-family:Arial,sans-serif\">"
                + "<strong>AllForAll charges 0% platform fees.</strong> "
                + "Every cent of your monetary donation reaches the coordinating organization directly.</p>"
                + "</div>";

        return emailShell("💛", "Donation Received — Thank You", "#d97706", body,
                "This transactional email was sent because you pledged a donation through AllForAll. Contact talktous@allforall.help with any questions.");
    }

    private String buildVolunteerReceiptHtml(
            String volunteerName, String crisisName, String crisisLocation,
            String message, List<String> skills, int capacity, List<String> orgEmails) {

        String skillsHtml = (skills != null && !skills.isEmpty())
                ? "<p style=\"margin:4px 0;font-size:13px;color:#374151;font-family:Arial,sans-serif\">Skills: <strong>" + esc(String.join(", ", skills)) + "</strong></p>"
                : "";
        String orgsHtml = (orgEmails != null && !orgEmails.isEmpty())
                ? "<p style=\"font-size:13px;color:#374151;font-family:Arial,sans-serif\">Notified: " + esc(String.join(", ", orgEmails)) + "</p>"
                : "<p style=\"font-size:13px;color:#6b7280;font-family:Arial,sans-serif\">No organizations were selected &mdash; your offer has been recorded.</p>";

        String body =
                "<p style=\"color:#374151;margin-top:0;font-size:16px;font-family:Arial,sans-serif\">Hi <strong>" + esc(volunteerName) + "</strong>,</p>"

                + "<p style=\"color:#374151;font-size:15px;line-height:1.7;font-family:Arial,sans-serif\">"
                + "Thank you, thank you, thank you. 🌍</p>"

                + "<p style=\"color:#374151;font-size:14px;line-height:1.7;font-family:Arial,sans-serif\">"
                + "You saw people in crisis and offered your time, your skills, and your energy. "
                + "That is extraordinary. Your offer to help with the <strong>" + esc(crisisName) + "</strong> response "
                + "has been registered and the organizations have been notified.</p>"

                // — What you offered —
                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:24px 0 8px;font-family:Arial,sans-serif\">What you offered</h2>"
                + "<div style=\"background:#f0fdf9;border:1px solid #99f6e4;border-radius:10px;padding:16px 20px\">"
                + "<p style=\"margin:0 0 6px;font-size:15px;font-weight:700;color:#111827;font-family:Arial,sans-serif\">" + esc(crisisName) + "</p>"
                + (crisisLocation != null ? "<p style=\"margin:0 0 4px;font-size:13px;color:#374151;font-family:Arial,sans-serif\">&#128205; " + esc(crisisLocation) + "</p>" : "")
                + "<p style=\"margin:4px 0;font-size:14px;font-weight:700;color:#0D9488;font-family:Arial,sans-serif\">Capacity: " + capacity + " person-days</p>"
                + skillsHtml
                + (message != null ? "<div style=\"margin-top:10px;padding:12px 14px;background:white;border-left:3px solid #0D9488;border-radius:4px\">"
                  + "<p style=\"margin:0;font-size:13px;color:#374151;font-style:italic;font-family:Arial,sans-serif\">\"" + esc(message) + "\"</p></div>" : "")
                + "</div>"

                // — Organizations notified —
                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:24px 0 8px;font-family:Arial,sans-serif\">Organizations we notified</h2>"
                + orgsHtml

                // — What happens next —
                + "<div style=\"background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px 20px;margin-top:20px\">"
                + "<p style=\"margin:0 0 10px;font-size:14px;font-weight:700;color:#92400e;font-family:Arial,sans-serif\">🤝 What happens next?</p>"
                + "<p style=\"margin:0 0 8px;font-size:13px;color:#78350f;line-height:1.7;font-family:Arial,sans-serif\">"
                + "AllForAll connected you with the right people — now the rest is yours. "
                + "<strong>All logistics, schedules, and field coordination happen directly between you and the organizations above.</strong> "
                + "They will reach out to you with next steps.</p>"
                + "<p style=\"margin:0;font-size:13px;color:#78350f;font-family:Arial,sans-serif\">"
                + "Just keep an eye on your inbox. The world needs people like you.</p>"
                + "</div>"

                // — Close —
                + "<div style=\"margin-top:28px;padding-top:20px;border-top:1px solid #f0f0f0;text-align:center\">"
                + "<p style=\"font-size:14px;color:#4b5563;line-height:1.8;font-family:Arial,sans-serif;font-style:italic\">"
                + "&ldquo;The world needs more givers. You are one of them.&rdquo;</p>"
                + "<p style=\"font-size:13px;color:#6b7280;margin-top:12px;font-family:Arial,sans-serif\">"
                + "With love,<br><strong style=\"color:#0D9488\">The AllForAll Team 🌍</strong></p>"
                + "</div>";

        return emailShell("🌍", "Your Offer Is With the Organizations!", "#0D9488", body,
                "This transactional email was sent because you submitted a volunteer offer through AllForAll. "
                + "Contact talktous@allforall.help with any questions.");
    }

    // ── Org row helper ────────────────────────────────────────────────────────

    private String buildOrgRow(ContactOrganization org, Set<String> notifiedEmails) {
        String typeLabel = switch (org.type()) {
            case "UN_AGENCY"          -> "UN Agency";
            case "NATIONAL_SOCIETY"   -> "National Society";
            case "GOVERNMENT_CLUSTER" -> "Government / Cluster";
            default                   -> "International NGO";
        };
        String typeColor = switch (org.type()) {
            case "UN_AGENCY"          -> "#1d4ed8";
            case "NATIONAL_SOCIETY"   -> "#b91c1c";
            case "GOVERNMENT_CLUSTER" -> "#374151";
            default                   -> "#0f766e";
        };
        boolean notified = org.email() != null && !org.email().isBlank() && notifiedEmails.contains(org.email());
        String links = "";
        if (org.website() != null)
            links += " <a href=\"" + esc(org.website()) + "\" style=\"color:#0f766e;font-size:12px;font-family:Arial,sans-serif\">Website</a>";
        if (org.email() != null && !org.email().isBlank())
            links += " &middot; <a href=\"mailto:" + esc(org.email()) + "\" style=\"color:#0f766e;font-size:12px;font-family:Arial,sans-serif\">" + esc(org.email()) + "</a>";

        return "<div style=\"border:1px solid #e5e7eb;border-radius:8px;padding:12px 14px;margin-bottom:8px\">"
             + "<div style=\"margin-bottom:4px\">"
             + "<span style=\"font-size:11px;font-weight:600;color:" + typeColor + ";background:" + typeColor + "20;padding:2px 7px;border-radius:20px;font-family:Arial,sans-serif\">" + esc(typeLabel) + "</span>"
             + (notified ? " <span style=\"font-size:11px;color:#059669;background:#d1fae5;padding:2px 7px;border-radius:20px;font-family:Arial,sans-serif\">✉ Notified</span>" : "")
             + "</div>"
             + "<p style=\"margin:2px 0;font-size:13px;font-weight:600;color:#111827;font-family:Arial,sans-serif\">" + esc(org.name()) + "</p>"
             + (links.isBlank() ? "" : "<p style=\"margin:3px 0\">" + links + "</p>")
             + (org.relevance() != null ? "<p style=\"margin:4px 0;font-size:12px;color:#6b7280;font-family:Arial,sans-serif\">" + esc(org.relevance()) + "</p>" : "")
             + "</div>";
    }

    // ── Impact receipt ─────────────────────────────────────────────────────────

    public void sendImpactReceipt(String donorName, String donorEmail,
                                   String crisisName, String impactSummary, String donationStatus) {
        if (!available) return;
        Thread.ofVirtual().start(() -> {
            try {
                String subject = "7-day update: your donation to \"" + crisisName + "\"";
                String html = buildImpactReceiptHtml(donorName, crisisName, impactSummary, donationStatus);
                send(userRecipient(donorEmail), subject, html);
            } catch (Exception e) {
                log.warn("Failed to send impact receipt to {}: {}", donorEmail, e.getMessage());
            }
        });
    }

    private String buildImpactReceiptHtml(String donorName, String crisisName,
                                           String impactSummary, String donationStatus) {
        String statusColor = switch (donationStatus) {
            case "DISTRIBUTED" -> "#059669";
            case "ALLOCATED"   -> "#7c3aed";
            case "RECEIVED"    -> "#2563eb";
            default            -> "#d97706";
        };
        String statusLabel = switch (donationStatus) {
            case "DISTRIBUTED" -> "Distributed to beneficiaries";
            case "ALLOCATED"   -> "Allocated to a response team";
            case "RECEIVED"    -> "Received by the organization";
            default            -> "Pledged — awaiting confirmation";
        };
        String impactBlock = (impactSummary != null && !impactSummary.isBlank())
                ? "<div style=\"background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin:16px 0;font-family:Arial,sans-serif\">"
                  + "<p style=\"margin:0;font-size:13px;color:#374151\">" + esc(impactSummary) + "</p></div>"
                : "<p style=\"font-size:13px;color:#6b7280;font-family:Arial,sans-serif\">The coordinating organization will report on usage soon. "
                  + "We’ll send you another update once that’s available.</p>";

        String body =
                "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">Hi <strong>" + esc(donorName) + "</strong>,</p>"
                + "<p style=\"color:#374151;font-family:Arial,sans-serif\">It’s been 7 days since your donation to the "
                + "<strong>" + esc(crisisName) + "</strong> response. Here’s the latest status:</p>"
                + "<div style=\"display:inline-block;background:" + statusColor + "20;color:" + statusColor
                + ";border:1px solid " + statusColor + "40;border-radius:20px;padding:4px 12px;font-size:12px;font-weight:600;margin-bottom:16px;font-family:Arial,sans-serif\">"
                + esc(statusLabel) + "</div>"
                + "<h2 style=\"font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;margin:16px 0 6px;font-family:Arial,sans-serif\">Impact report</h2>"
                + impactBlock
                + "<div style=\"margin-top:20px;padding:16px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px\">"
                + "<p style=\"margin:0;font-size:12px;color:#92400e;font-family:Arial,sans-serif\">"
                + "<strong>AllForAll charges 0% platform fees.</strong> "
                + "Every cent of your monetary donation reaches the coordinating organization directly.</p>"
                + "</div>";

        return emailShell("📊", "7-Day Impact Update", "#0f766e", body,
                "This update was sent 7 days after your donation was recorded on AllForAll. Contact talktous@allforall.help with any questions.");
    }

    // ── Email verification ─────────────────────────────────────────────────────

    public void sendEmailVerification(String recipientName, String recipientEmail, String verifyUrl) {
        if (!available) return;
        Thread.ofVirtual().start(() -> {
            try {
                String subject = "Verify your AllForAll account";
                String body =
                        "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">Hi <strong>" + esc(recipientName) + "</strong>,</p>"
                        + "<p style=\"color:#374151;font-family:Arial,sans-serif\">Welcome to AllForAll. Please verify your email to activate your account.</p>"
                        + "<div style=\"text-align:center;margin:28px 0\">"
                        + "<a href=\"" + esc(verifyUrl) + "\" style=\"background:#0D9488;color:white;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:700;font-size:15px;font-family:Arial,sans-serif\">Verify email address</a>"
                        + "</div>"
                        + "<p style=\"font-size:12px;color:#6b7280;font-family:Arial,sans-serif\">This link expires in 24 hours. If you did not create an account, you can safely ignore this email.</p>";
                String html = emailShell("✉", "Confirm your email", "#0f766e", body,
                        "This verification email was sent because an account was created with this address on AllForAll. If this wasn’t you, ignore it safely.");
                send(userRecipient(recipientEmail), subject, html);
            } catch (Exception e) {
                log.warn("Failed to send verification email to {}: {}", recipientEmail, e.getMessage());
            }
        });
    }

    // ── Password reset ─────────────────────────────────────────────────────────

    public void sendPasswordReset(String recipientName, String recipientEmail, String resetUrl) {
        if (!available) return;
        Thread.ofVirtual().start(() -> {
            try {
                String subject = "Reset your AllForAll password";
                String body =
                        "<p style=\"color:#374151;margin-top:0;font-family:Arial,sans-serif\">Hi <strong>" + esc(recipientName) + "</strong>,</p>"
                        + "<p style=\"color:#374151;font-family:Arial,sans-serif\">We received a request to reset your password. Click the button below — the link expires in 1 hour.</p>"
                        + "<div style=\"text-align:center;margin:28px 0\">"
                        + "<a href=\"" + esc(resetUrl) + "\" style=\"background:#F97316;color:white;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:700;font-size:15px;font-family:Arial,sans-serif\">Reset password</a>"
                        + "</div>"
                        + "<p style=\"font-size:12px;color:#6b7280;font-family:Arial,sans-serif\">If you didn’t request this, you can safely ignore this email. Your password will not change.</p>";
                String html = emailShell("🔐", "Password reset", "#374151", body,
                        "This email was sent because a password reset was requested for your AllForAll account. If this wasn’t you, contact talktous@allforall.help immediately.");
                send(userRecipient(recipientEmail), subject, html);
            } catch (Exception e) {
                log.warn("Failed to send password reset email to {}: {}", recipientEmail, e.getMessage());
            }
        });
    }

    // ── Helpers ────────────────────────────────────────────────────────────────

    private String describeOffer(Donation donation) {
        return donation.getType().name().equals("MONETARY")
                ? (donation.getAmount() != null ? donation.getAmount() + " " + donation.getCurrency() : "Monetary donation")
                : (donation.getItemName() != null
                        ? (donation.getQuantity() != null ? donation.getQuantity() + " " + donation.getUnit() + " of " : "") + donation.getItemName()
                        : "Goods donation");
    }

    private String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    /** Derives a readable plain-text alternative from an email's HTML — mail providers score
     *  multipart (HTML + text) messages as meaningfully less spam-like than HTML-only ones. */
    private String toPlainText(String html) {
        String withBreaks = html
                .replaceAll("(?is)<br\\s*/?>", "\n")
                .replaceAll("(?is)</p>", "\n\n")
                .replaceAll("(?is)</div>", "\n")
                .replaceAll("(?is)</h[1-6]>", "\n\n")
                .replaceAll("(?is)</li>", "\n");
        String stripped = withBreaks.replaceAll("(?is)<[^>]+>", "");

        java.util.regex.Matcher m = java.util.regex.Pattern.compile("&#(\\d+);").matcher(stripped);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            m.appendReplacement(sb, java.util.regex.Matcher.quoteReplacement(
                    new String(Character.toChars(Integer.parseInt(m.group(1))))));
        }
        m.appendTail(sb);

        return sb.toString()
                .replace("&nbsp;", " ").replace("&mdash;", "—").replace("&middot;", "·")
                .replace("&rdquo;", "”").replace("&ldquo;", "“").replace("&copy;", "©")
                .replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"")
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n[ \\t]+", "\n")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }
}
