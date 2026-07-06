package org.oneforall.web;

import jakarta.validation.Valid;
import org.oneforall.domain.enums.DonationStatus;
import org.oneforall.dto.DonationDtos.DonationRequest;
import org.oneforall.dto.DonationDtos.DonationResponse;
import org.oneforall.dto.DonationDtos.DonationStatusUpdate;
import org.oneforall.service.DonationService;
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
@RequestMapping("/api/donations")
public class DonationController {

    private final DonationService donationService;

    public DonationController(DonationService donationService) {
        this.donationService = donationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("isAuthenticated()")
    public DonationResponse create(@Valid @RequestBody DonationRequest req) {
        return donationService.create(req);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public List<DonationResponse> list(
            @RequestParam(required = false) Long crisisId,
            @RequestParam(required = false) DonationStatus status) {
        if (crisisId != null) return donationService.findByCrisis(crisisId);
        if (status != null) return donationService.findByStatus(status);
        return donationService.findAll();
    }

    @GetMapping("/mine")
    @PreAuthorize("isAuthenticated()")
    public List<DonationResponse> mine() {
        return donationService.findByCurrentDonor();
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public DonationResponse updateStatus(@PathVariable Long id,
                                         @Valid @RequestBody DonationStatusUpdate req) {
        return donationService.updateStatus(id, req);
    }
}
