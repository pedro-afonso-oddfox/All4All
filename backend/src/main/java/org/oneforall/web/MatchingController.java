package org.oneforall.web;

import org.oneforall.dto.MatchDtos.MatchResult;
import org.oneforall.service.MatchingService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/match")
public class MatchingController {

    private final MatchingService matchingService;

    public MatchingController(MatchingService matchingService) {
        this.matchingService = matchingService;
    }

    @GetMapping("/help-requests/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public MatchResult matchForRequest(@PathVariable Long id) {
        return matchingService.matchForRequest(id);
    }
}
