package org.all4all.web;

import jakarta.validation.Valid;
import org.all4all.dto.TeamDtos.MemberIdsRequest;
import org.all4all.dto.TeamDtos.ResourceIdsRequest;
import org.all4all.dto.TeamDtos.TeamRequest;
import org.all4all.dto.TeamDtos.TeamResponse;
import org.all4all.service.TeamService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/teams")
public class TeamController {

    private final TeamService teamService;

    public TeamController(TeamService teamService) {
        this.teamService = teamService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse create(@Valid @RequestBody TeamRequest req) {
        return teamService.create(req);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public List<TeamResponse> list(@RequestParam(required = false) Long crisisId) {
        return crisisId != null ? teamService.findByCrisis(crisisId) : teamService.findAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse get(@PathVariable Long id) {
        return teamService.get(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse update(@PathVariable Long id, @Valid @RequestBody TeamRequest req) {
        return teamService.update(id, req);
    }

    @PostMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse addMembers(@PathVariable Long id, @Valid @RequestBody MemberIdsRequest req) {
        return teamService.addMembers(id, req);
    }

    @DeleteMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse removeMembers(@PathVariable Long id, @Valid @RequestBody MemberIdsRequest req) {
        return teamService.removeMembers(id, req);
    }

    @PostMapping("/{id}/resources")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse addResources(@PathVariable Long id, @Valid @RequestBody ResourceIdsRequest req) {
        return teamService.addResources(id, req);
    }

    @DeleteMapping("/{id}/resources")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public TeamResponse removeResources(@PathVariable Long id, @Valid @RequestBody ResourceIdsRequest req) {
        return teamService.removeResources(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        teamService.delete(id);
    }
}
