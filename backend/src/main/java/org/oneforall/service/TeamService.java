package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.Provider;
import org.oneforall.domain.Resource;
import org.oneforall.domain.Team;
import org.oneforall.domain.User;
import org.oneforall.dto.TeamDtos.MemberIdsRequest;
import org.oneforall.dto.TeamDtos.ResourceIdsRequest;
import org.oneforall.dto.TeamDtos.TeamRequest;
import org.oneforall.dto.TeamDtos.TeamResponse;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.ResourceRepository;
import org.oneforall.repository.TeamRepository;
import org.oneforall.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class TeamService {

    private final TeamRepository teamRepository;
    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;
    private final ResourceRepository resourceRepository;
    private final CrisisService crisisService;

    public TeamService(TeamRepository teamRepository, UserRepository userRepository,
                       ProviderRepository providerRepository, ResourceRepository resourceRepository,
                       CrisisService crisisService) {
        this.teamRepository = teamRepository;
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.resourceRepository = resourceRepository;
        this.crisisService = crisisService;
    }

    public TeamResponse create(TeamRequest req) {
        Team team = new Team();
        team.setName(req.name());
        team.setCoordinator(currentUser());
        if (req.crisisId() != null) team.setCrisis(crisisService.require(req.crisisId()));
        if (req.status() != null) team.setStatus(req.status());
        team.setNotes(req.notes());
        return toResponse(teamRepository.save(team));
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> findAll() {
        return teamRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> findByCrisis(Long crisisId) {
        return teamRepository.findByCrisisId(crisisId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public TeamResponse get(Long id) {
        return toResponse(require(id));
    }

    public TeamResponse update(Long id, TeamRequest req) {
        Team team = require(id);
        team.setName(req.name());
        if (req.crisisId() != null) team.setCrisis(crisisService.require(req.crisisId()));
        if (req.status() != null) team.setStatus(req.status());
        team.setNotes(req.notes());
        return toResponse(teamRepository.save(team));
    }

    public TeamResponse addMembers(Long id, MemberIdsRequest req) {
        Team team = require(id);
        Set<Provider> providers = req.providerIds().stream()
                .map(pid -> providerRepository.findById(pid)
                        .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + pid)))
                .collect(Collectors.toSet());
        team.getMembers().addAll(providers);
        return toResponse(teamRepository.save(team));
    }

    public TeamResponse removeMembers(Long id, MemberIdsRequest req) {
        Team team = require(id);
        team.getMembers().removeIf(p -> req.providerIds().contains(p.getId()));
        return toResponse(teamRepository.save(team));
    }

    public TeamResponse addResources(Long id, ResourceIdsRequest req) {
        Team team = require(id);
        Set<Resource> resources = req.resourceIds().stream()
                .map(rid -> resourceRepository.findById(rid)
                        .orElseThrow(() -> new EntityNotFoundException("Resource not found: " + rid)))
                .collect(Collectors.toSet());
        team.getResources().addAll(resources);
        return toResponse(teamRepository.save(team));
    }

    public TeamResponse removeResources(Long id, ResourceIdsRequest req) {
        Team team = require(id);
        team.getResources().removeIf(r -> req.resourceIds().contains(r.getId()));
        return toResponse(teamRepository.save(team));
    }

    public void delete(Long id) {
        teamRepository.delete(require(id));
    }

    Team require(Long id) {
        return teamRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Team not found: " + id));
    }

    TeamResponse toResponse(Team t) {
        return new TeamResponse(
                t.getId(), t.getName(), t.getStatus(),
                t.getCoordinator() != null ? t.getCoordinator().getId() : null,
                t.getCrisis() != null ? t.getCrisis().getId() : null,
                t.getMembers().stream().map(Provider::getId).collect(Collectors.toSet()),
                t.getResources().stream().map(Resource::getId).collect(Collectors.toSet()),
                t.getNotes());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
    }
}
