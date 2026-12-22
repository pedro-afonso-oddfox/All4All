package org.all4all.service;

import jakarta.persistence.EntityNotFoundException;
import org.all4all.domain.Crisis;
import org.all4all.domain.enums.CrisisStatus;
import org.all4all.domain.enums.CrisisType;
import org.all4all.domain.enums.Severity;
import org.all4all.dto.CrisisDtos.CrisisRequest;
import org.all4all.dto.CrisisDtos.CrisisResponse;
import org.all4all.dto.CrisisDtos.NewsEventPromoteRequest;
import org.all4all.dto.NewsDtos.NewsEvent;
import org.all4all.repository.CrisisRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CrisisService {

    private final CrisisRepository crisisRepository;
    private final NewsService newsService;

    public CrisisService(CrisisRepository crisisRepository, NewsService newsService) {
        this.crisisRepository = crisisRepository;
        this.newsService = newsService;
    }

    public CrisisResponse create(CrisisRequest req) {
        Crisis crisis = new Crisis();
        apply(crisis, req);
        return toResponse(crisisRepository.save(crisis));
    }

    /**
     * Idempotent: returns existing crisis if one with the same name already exists. Any user can call
     * this, so the crisis is built from our own copy of the event, never from what the client sent.
     */
    public CrisisResponse fromNewsEvent(NewsEventPromoteRequest req) {
        return crisisRepository.findFirstByNameIgnoreCase(truncate(req.headline(), 255))
                .map(this::toResponse)
                .orElseGet(() -> {
                    NewsEvent event = newsService.getRecentEvents().stream()
                            .filter(e -> e.headline().equals(req.headline()))
                            .findFirst()
                            .orElseThrow(() -> new IllegalStateException(
                                    "This event is no longer in the live feed. Refresh and pick another crisis."));
                    Crisis c = new Crisis();
                    c.setName(truncate(event.headline(), 255));
                    c.setLocation(truncate(event.location(), 255));
                    c.setDescription(truncate(event.summary(), 2000));
                    c.setStatus(CrisisStatus.ACTIVE);
                    c.setType(parseCrisisType(event.crisisType()));
                    c.setSeverity(parseSeverity(event.severity()));
                    return toResponse(crisisRepository.save(c));
                });
    }

    private static String truncate(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }

    private CrisisType parseCrisisType(String raw) {
        if (raw == null) return CrisisType.OTHER;
        try { return CrisisType.valueOf(raw.toUpperCase()); } catch (IllegalArgumentException e) { return CrisisType.OTHER; }
    }

    private Severity parseSeverity(String raw) {
        if (raw == null) return Severity.MODERATE;
        try { return Severity.valueOf(raw.toUpperCase()); } catch (IllegalArgumentException e) { return Severity.MODERATE; }
    }

    @Transactional(readOnly = true)
    public List<CrisisResponse> findAll() {
        return crisisRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<CrisisResponse> findActive() {
        return crisisRepository.findByStatus(CrisisStatus.ACTIVE).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CrisisResponse get(Long id) {
        return toResponse(require(id));
    }

    public CrisisResponse update(Long id, CrisisRequest req) {
        Crisis crisis = require(id);
        apply(crisis, req);
        return toResponse(crisisRepository.save(crisis));
    }

    public void delete(Long id) {
        crisisRepository.delete(require(id));
    }

    Crisis require(Long id) {
        return crisisRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Crisis not found: " + id));
    }

    private void apply(Crisis c, CrisisRequest req) {
        c.setName(req.name());
        c.setType(req.type());
        c.setSeverity(req.severity());
        if (req.status() != null) c.setStatus(req.status());
        c.setLocation(req.location());
        c.setLatitude(req.latitude());
        c.setLongitude(req.longitude());
        c.setDescription(req.description());
        c.setStartedOn(req.startedOn());
        if (req.sourceName() != null) c.setSourceName(req.sourceName());
        if (req.sourceUrl() != null) c.setSourceUrl(req.sourceUrl());
        if (req.verified() != null) c.setVerified(req.verified());
    }

    CrisisResponse toResponse(Crisis c) {
        return new CrisisResponse(
                c.getId(), c.getName(), c.getType(), c.getSeverity(), c.getStatus(),
                c.getLocation(), c.getLatitude(), c.getLongitude(),
                c.getDescription(), c.getStartedOn(),
                c.getSourceName(), c.getSourceUrl(), c.isVerified());
    }
}
