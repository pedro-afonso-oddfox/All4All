package org.oneforall.web;

import jakarta.validation.Valid;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.dto.HelpRequestDtos.CreateHelpRequest;
import org.oneforall.dto.HelpRequestDtos.HelpRequestResponse;
import org.oneforall.service.HelpRequestService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/help-requests")
public class HelpRequestController {

    private final HelpRequestService helpRequestService;

    public HelpRequestController(HelpRequestService helpRequestService) {
        this.helpRequestService = helpRequestService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("isAuthenticated()")
    public HelpRequestResponse create(@Valid @RequestBody CreateHelpRequest req) {
        return helpRequestService.create(req);
    }

    @GetMapping
    public List<HelpRequestResponse> list(
            @RequestParam(required = false) Boolean openOnly,
            @RequestParam(required = false) NeedCategory category,
            @RequestParam(required = false) Long crisisId) {
        if (crisisId != null) return helpRequestService.findByCrisis(crisisId);
        if (category != null) return helpRequestService.findByCategory(category);
        if (Boolean.TRUE.equals(openOnly)) return helpRequestService.findOpen();
        return helpRequestService.findAll();
    }

    @GetMapping("/{id}")
    public HelpRequestResponse get(@PathVariable Long id) {
        return helpRequestService.get(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public void delete(@PathVariable Long id) {
        helpRequestService.delete(id);
    }
}
