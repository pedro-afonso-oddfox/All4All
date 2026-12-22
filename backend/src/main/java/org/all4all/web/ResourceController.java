package org.all4all.web;

import jakarta.validation.Valid;
import org.all4all.domain.enums.ResourceCategory;
import org.all4all.dto.ResourceDtos.ResourceRequest;
import org.all4all.dto.ResourceDtos.ResourceResponse;
import org.all4all.service.ResourceService;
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
@RequestMapping("/api/resources")
public class ResourceController {

    private final ResourceService resourceService;

    public ResourceController(ResourceService resourceService) {
        this.resourceService = resourceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR') or (#req.ownerProviderId() != null and @providerSecurity.isOwner(#req.ownerProviderId()))")
    public ResourceResponse create(@Valid @RequestBody ResourceRequest req) {
        return resourceService.create(req);
    }

    @GetMapping
    public List<ResourceResponse> list(
            @RequestParam(required = false) Boolean availableOnly,
            @RequestParam(required = false) ResourceCategory category) {
        if (category != null) return resourceService.findByCategory(category);
        if (Boolean.TRUE.equals(availableOnly)) return resourceService.findAvailable();
        return resourceService.findAll();
    }

    @GetMapping("/{id}")
    public ResourceResponse get(@PathVariable Long id) {
        return resourceService.get(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public ResourceResponse update(@PathVariable Long id, @Valid @RequestBody ResourceRequest req) {
        return resourceService.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public void delete(@PathVariable Long id) {
        resourceService.delete(id);
    }
}
