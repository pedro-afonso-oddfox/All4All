package org.all4all.web;

import jakarta.validation.Valid;
import org.all4all.domain.enums.ApplicationStatus;
import org.all4all.dto.ApplicationDtos.ApplicationResponse;
import org.all4all.dto.ApplicationDtos.ApplyRequest;
import org.all4all.service.ApplicationService;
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
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping("/help-requests/{helpRequestId}")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PROVIDER')")
    public ApplicationResponse apply(@PathVariable Long helpRequestId,
                                     @Valid @RequestBody ApplyRequest req) {
        return applicationService.apply(helpRequestId, req);
    }

    @GetMapping("/help-requests/{helpRequestId}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public List<ApplicationResponse> byHelpRequest(@PathVariable Long helpRequestId) {
        return applicationService.findByHelpRequest(helpRequestId);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('PROVIDER')")
    public List<ApplicationResponse> mine() {
        return applicationService.findByCurrentProvider();
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public ApplicationResponse updateStatus(@PathVariable Long id,
                                            @RequestParam ApplicationStatus status) {
        return applicationService.updateStatus(id, status);
    }
}
