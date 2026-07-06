package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.Deployment;
import org.oneforall.domain.HelpRequest;
import org.oneforall.domain.enums.DeploymentStatus;
import org.oneforall.domain.enums.RequestStatus;
import org.oneforall.dto.DeploymentDtos.DeploymentResponse;
import org.oneforall.dto.DeploymentDtos.StatusUpdateRequest;
import org.oneforall.repository.DeploymentRepository;
import org.oneforall.repository.HelpRequestRepository;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.TeamRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@Transactional
public class DeploymentService {

    private final DeploymentRepository deploymentRepository;
    private final HelpRequestRepository helpRequestRepository;
    private final ProviderRepository providerRepository;
    private final TeamRepository teamRepository;
    private final AuditService auditService;

    public DeploymentService(DeploymentRepository deploymentRepository,
                              HelpRequestRepository helpRequestRepository,
                              ProviderRepository providerRepository,
                              TeamRepository teamRepository,
                              AuditService auditService) {
        this.deploymentRepository = deploymentRepository;
        this.helpRequestRepository = helpRequestRepository;
        this.providerRepository = providerRepository;
        this.teamRepository = teamRepository;
        this.auditService = auditService;
    }

    public DeploymentResponse deploy(Long helpRequestId, Long providerId, Long teamId) {
        if (providerId == null && teamId == null) {
            throw new IllegalArgumentException("Either providerId or teamId must be supplied");
        }
        HelpRequest hr = helpRequestRepository.findById(helpRequestId)
                .orElseThrow(() -> new EntityNotFoundException("HelpRequest not found: " + helpRequestId));

        Deployment d = new Deployment();
        d.setHelpRequest(hr);
        if (providerId != null) {
            d.setProvider(providerRepository.findById(providerId)
                    .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + providerId)));
        }
        if (teamId != null) {
            d.setTeam(teamRepository.findById(teamId)
                    .orElseThrow(() -> new EntityNotFoundException("Team not found: " + teamId)));
        }
        return toResponse(deploymentRepository.save(d));
    }

    @Transactional(readOnly = true)
    public List<DeploymentResponse> findByHelpRequest(Long helpRequestId) {
        return deploymentRepository.findByHelpRequestId(helpRequestId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DeploymentResponse get(Long id) {
        return toResponse(require(id));
    }

    public DeploymentResponse updateStatus(Long id, StatusUpdateRequest req) {
        Deployment d = require(id);
        DeploymentStatus prev = d.getStatus();
        d.setStatus(req.status());
        d.setNotes(req.notes());

        if (req.status() == DeploymentStatus.DEPLOYED && prev != DeploymentStatus.DEPLOYED) {
            d.setDeployedAt(Instant.now());
        }
        if (req.status() == DeploymentStatus.COMPLETED && prev != DeploymentStatus.COMPLETED) {
            d.setCompletedAt(Instant.now());
            updateFulfillment(d.getHelpRequest());
        }

        DeploymentResponse result = toResponse(deploymentRepository.save(d));
        String actor = SecurityContextHolder.getContext().getAuthentication().getName();
        auditService.logStatusChange("DEPLOYMENT", id, prev.name(), req.status().name(), actor, req.notes());
        return result;
    }

    private void updateFulfillment(HelpRequest hr) {
        hr.setQuantityFulfilled(hr.getQuantityFulfilled() + 1);
        if (hr.getQuantityFulfilled() >= hr.getQuantityNeeded()) {
            hr.setStatus(RequestStatus.FULFILLED);
        } else {
            hr.setStatus(RequestStatus.PARTIALLY_FULFILLED);
        }
        helpRequestRepository.save(hr);
    }

    private Deployment require(Long id) {
        return deploymentRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Deployment not found: " + id));
    }

    DeploymentResponse toResponse(Deployment d) {
        return new DeploymentResponse(
                d.getId(),
                d.getHelpRequest().getId(),
                d.getProvider() != null ? d.getProvider().getId() : null,
                d.getTeam() != null ? d.getTeam().getId() : null,
                d.getStatus(), d.getNotes(), d.getDeployedAt(), d.getCompletedAt());
    }
}
