package org.all4all.service;

import org.all4all.domain.Crisis;
import org.all4all.domain.enums.CrisisStatus;
import org.all4all.dto.NewsDtos.AiCrisisAnalysis;
import org.all4all.dto.NewsDtos.NewsEvent;
import org.all4all.repository.CrisisRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Polls disaster/crisis RSS feeds every 15 minutes, sends each article to Claude
 * for analysis, and broadcasts confirmed crisis events over SSE. Subscribers
 * connecting mid-session receive the last 50 cached events immediately.
 */
@Service
public class NewsService {

    private static final Logger log = LoggerFactory.getLogger(NewsService.class);

    private static final List<String> RSS_FEEDS = List.of(
            "https://www.gdacs.org/xml/rss.xml",
            "https://reliefweb.int/updates/rss.xml"
    );

    private static final int MAX_SUBSCRIBERS = 1000;

    private final AiCrisisAnalyzerService analyzer;
    private final CrisisRepository crisisRepository;
    private final HttpClient httpClient;
    private final CopyOnWriteArrayList<SseEmitter> emitters = new CopyOnWriteArrayList<>();
    private final ConcurrentLinkedDeque<NewsEvent> recentEvents = new ConcurrentLinkedDeque<>();

    // Bounded seen-URL set: evicts oldest entries beyond 2000
    private final Set<String> seenUrls = Collections.newSetFromMap(
            Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Boolean> e) {
                    return size() > 2000;
                }
            }));

    public NewsService(AiCrisisAnalyzerService analyzer, CrisisRepository crisisRepository) {
        this.analyzer = analyzer;
        this.crisisRepository = crisisRepository;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Scheduled(fixedDelay = 900_000, initialDelay = 10_000)
    public void pollFeeds() {
        for (String feedUrl : RSS_FEEDS) {
            try {
                for (RssItem item : fetchRss(feedUrl)) {
                    if (seenUrls.add(item.link())) {
                        processItem(item);
                    }
                }
            } catch (Exception e) {
                log.warn("RSS fetch failed [{}]: {}", feedUrl, e.getMessage());
            }
        }
    }

    public SseEmitter subscribe() {
        if (emitters.size() >= MAX_SUBSCRIBERS) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Live feed is full");
        }
        SseEmitter emitter = new SseEmitter(300_000L);
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        emitter.onError(e -> emitters.remove(emitter));

        // Flush headers immediately so EventSource.onopen fires in the browser
        try {
            emitter.send(SseEmitter.event().comment("connected"));
        } catch (Exception e) {
            emitter.completeWithError(e);
            return emitter;
        }

        // Replay cached events so the client gets context immediately
        List<NewsEvent> snapshot = new ArrayList<>(recentEvents);
        try {
            for (NewsEvent event : snapshot) {
                emitter.send(SseEmitter.event().name("crisis").data(event));
            }
        } catch (Exception e) {
            emitter.completeWithError(e);
        }
        return emitter;
    }

    public List<NewsEvent> getRecentEvents() {
        return List.copyOf(recentEvents);
    }

    // ── internal ────────────────────────────────────────────────────────────

    private void processItem(RssItem item) {
        AiCrisisAnalysis analysis = analyzer.analyze(item.title(), item.description(), item.link());
        if (!analysis.isCrisis()) return;

        Long relatedCrisisId = findRelatedCrisis(analysis.location());
        String applyUrl = relatedCrisisId != null
                ? "/help-requests?crisisId=" + relatedCrisisId
                : "/help-requests";
        String donateUrl = relatedCrisisId != null
                ? "/donate?crisisId=" + relatedCrisisId
                : "/donate";

        NewsEvent event = new NewsEvent(
                UUID.randomUUID().toString(),
                item.title(),
                analysis.briefSummary(),
                item.link(),
                analysis.location(),
                analysis.crisisType(),
                analysis.severity(),
                analysis.resourcesNeeded(),
                analysis.skillsNeeded(),
                analysis.professionsNeeded(),
                analysis.estimatedAffected(),
                relatedCrisisId,
                applyUrl,
                donateUrl,
                Instant.now());

        cacheEvent(event);
        broadcast(event);
        log.info("Crisis event detected: {} ({})", item.title(), analysis.severity());
    }

    private void cacheEvent(NewsEvent event) {
        recentEvents.addLast(event);
        while (recentEvents.size() > 50) recentEvents.pollFirst();
    }

    private void broadcast(NewsEvent event) {
        List<SseEmitter> dead = new ArrayList<>();
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name("crisis").data(event));
            } catch (Exception e) {
                dead.add(emitter);
            }
        }
        emitters.removeAll(dead);
    }

    private Long findRelatedCrisis(String location) {
        if (location == null || location.isBlank()) return null;
        String loc = location.toLowerCase();
        return crisisRepository.findByStatus(CrisisStatus.ACTIVE).stream()
                .filter(c -> c.getLocation() != null && c.getLocation().toLowerCase().contains(loc))
                .map(Crisis::getId)
                .findFirst()
                .orElse(null);
    }

    private List<RssItem> fetchRss(String feedUrl) throws Exception {
        HttpResponse<String> response = httpClient.send(
                HttpRequest.newBuilder(URI.create(feedUrl))
                        .timeout(Duration.ofSeconds(15))
                        .GET()
                        .build(),
                HttpResponse.BodyHandlers.ofString());

        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        DocumentBuilder builder = factory.newDocumentBuilder();
        Document doc = builder.parse(new ByteArrayInputStream(
                response.body().getBytes(StandardCharsets.UTF_8)));

        NodeList items = doc.getElementsByTagName("item");
        List<RssItem> result = new ArrayList<>();
        for (int i = 0; i < Math.min(items.getLength(), 10); i++) {
            Element el = (Element) items.item(i);
            String title = text(el, "title");
            String link = text(el, "link");
            if (title != null && link != null && link.startsWith("http")) {
                result.add(new RssItem(title, link, stripHtml(text(el, "description"))));
            }
        }
        return result;
    }

    private static String text(Element parent, String tag) {
        NodeList nodes = parent.getElementsByTagName(tag);
        return nodes.getLength() > 0 ? nodes.item(0).getTextContent().trim() : null;
    }

    private static String stripHtml(String html) {
        if (html == null) return "";
        return html.replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim();
    }

    private record RssItem(String title, String link, String description) {}
}
