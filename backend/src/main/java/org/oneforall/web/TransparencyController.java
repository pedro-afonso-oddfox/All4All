package org.oneforall.web;

import org.oneforall.dto.TransparencyDtos.TransparencyStats;
import org.oneforall.service.TransparencyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/transparency")
public class TransparencyController {

    private final TransparencyService transparencyService;

    public TransparencyController(TransparencyService transparencyService) {
        this.transparencyService = transparencyService;
    }

    /** Public endpoint — no auth required. Powers the live transparency dashboard. */
    @GetMapping("/stats")
    public TransparencyStats stats() {
        return transparencyService.getStats();
    }
}
