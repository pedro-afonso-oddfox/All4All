package org.oneforall.web;

import jakarta.validation.Valid;
import org.oneforall.dto.ProviderDtos.ProviderRequest;
import org.oneforall.dto.ProviderDtos.ProviderResponse;
import org.oneforall.dto.TrustDtos.TrustAssessment;
import org.oneforall.service.AiProviderTrustService;
import org.oneforall.service.ProviderService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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
@RequestMapping("/api/providers")
public class ProviderController {

    private final ProviderService providerService;
    private final AiProviderTrustService trustService;

    public ProviderController(ProviderService providerService, AiProviderTrustService trustService) {
        this.providerService = providerService;
        this.trustService = trustService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("isAuthenticated()")
    public ProviderResponse createProfile(@Valid @RequestBody ProviderRequest req) {
        return providerService.createProfile(req);
    }

    @GetMapping
    public List<ProviderResponse> list(@RequestParam(defaultValue = "false") boolean availableOnly) {
        return availableOnly ? providerService.findAvailable() : providerService.findAll();
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ProviderResponse me() {
        return providerService.getByCurrentUser();
    }

    @GetMapping("/{id}")
    public ProviderResponse get(@PathVariable Long id) {
        return providerService.get(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR') or @providerSecurity.isOwner(#id)")
    public ProviderResponse update(@PathVariable Long id, @Valid @RequestBody ProviderRequest req) {
        return providerService.update(id, req);
    }

    @GetMapping("/{id}/trust")
    public TrustAssessment trust(@PathVariable Long id) {
        return trustService.assess(providerService.get(id));
    }
}
