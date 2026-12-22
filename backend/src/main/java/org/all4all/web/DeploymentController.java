package org.all4all.web;

import jakarta.validation.Valid;
import org.all4all.dto.DeploymentDtos.DeploymentResponse;
import org.all4all.dto.DeploymentDtos.StatusUpdateRequest;
import org.all4all.service.DeploymentService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/deployments")
public class DeploymentController {

    private final DeploymentService deploymentService;

    public DeploymentController(DeploymentService deploymentService) {
        this.deploymentService = deploymentService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public DeploymentResponse deploy(
            @RequestParam Long helpRequestId,
            @RequestParam(required = false) Long providerId,
            @RequestParam(required = false) Long teamId) {
        return deploymentService.deploy(helpRequestId, providerId, teamId);
    }

    @GetMapping("/help-requests/{helpRequestId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public List<DeploymentResponse> byHelpRequest(@PathVariable Long helpRequestId) {
        return deploymentService.findByHelpRequest(helpRequestId);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public DeploymentResponse get(@PathVariable Long id) {
        return deploymentService.get(id);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public DeploymentResponse updateStatus(@PathVariable Long id,
                                           @Valid @RequestBody StatusUpdateRequest req) {
        return deploymentService.updateStatus(id, req);
    }
}
