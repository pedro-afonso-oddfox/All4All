package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.Crisis;
import org.oneforall.domain.enums.CrisisStatus;
import org.oneforall.domain.enums.CrisisType;
import org.oneforall.domain.enums.Severity;
import org.oneforall.dto.CrisisDtos.CrisisRequest;
import org.oneforall.dto.CrisisDtos.CrisisResponse;
import org.oneforall.dto.CrisisDtos.NewsEventPromoteRequest;
import org.oneforall.repository.CrisisRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CrisisService {

    private final CrisisRepository crisisRepository;

    public CrisisService(CrisisRepository crisisRepository) {
        this.crisisRepository = crisisRepository;
    }

    public CrisisResponse create(CrisisRequest req) {
        Crisis crisis = new Crisis();
        apply(crisis, req);
        return toResponse(crisisRepository.save(crisis));
    }

    /** Idempotent: returns existing crisis if one with the same name already exists. */
    public CrisisResponse fromNewsEvent(NewsEventPromoteRequest req) {
        return crisisRepository.findByNameIgnoreCase(req.headline())
                .map(this::toResponse)
                .orElseGet(() -> {
                    Crisis c = new Crisis();
                    c.setName(req.headline());
                    c.setLocation(req.location());
                    c.setDescription(req.summary());
                    c.setStatus(CrisisStatus.ACTIVE);
                    c.setType(parseCrisisType(req.crisisType()));
                    c.setSeverity(parseSeverity(req.severity()));
                    return toResponse(crisisRepository.save(c));
                });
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
