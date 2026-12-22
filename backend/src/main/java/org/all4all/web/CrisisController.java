package org.all4all.web;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import org.all4all.domain.User;
import org.all4all.dto.CrisisContactDtos.CrisisContacts;
import org.all4all.dto.CrisisDtos.CrisisRequest;
import org.all4all.dto.CrisisDtos.CrisisResponse;
import org.all4all.dto.CrisisDtos.NewsEventPromoteRequest;
import org.all4all.dto.NewsDtos.DirectVolunteerRequest;
import org.all4all.dto.NewsDtos.VolunteerOfferRequest;
import org.all4all.repository.UserRepository;
import org.all4all.service.CrisisContactService;
import org.all4all.service.CrisisService;
import org.all4all.service.EmailService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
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
@RequestMapping("/api/crises")
public class CrisisController {

    private final CrisisService crisisService;
    private final CrisisContactService contactService;
    private final UserRepository userRepository;
    private final EmailService emailService;

    public CrisisController(CrisisService crisisService, CrisisContactService contactService,
                            UserRepository userRepository, EmailService emailService) {
        this.crisisService = crisisService;
        this.contactService = contactService;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public CrisisResponse create(@Valid @RequestBody CrisisRequest req) {
        return crisisService.create(req);
    }

    @GetMapping
    public List<CrisisResponse> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return activeOnly ? crisisService.findActive() : crisisService.findAll();
    }

    @GetMapping("/{id}")
    public CrisisResponse get(@PathVariable Long id) {
        return crisisService.get(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','COORDINATOR')")
    public CrisisResponse update(@PathVariable Long id, @Valid @RequestBody CrisisRequest req) {
        return crisisService.update(id, req);
    }

    @PostMapping("/from-news-event")
    @ResponseStatus(HttpStatus.CREATED)
    public CrisisResponse fromNewsEvent(@Valid @RequestBody NewsEventPromoteRequest req) {
        return crisisService.fromNewsEvent(req);
    }

    @GetMapping("/{id}/contacts")
    public CrisisContacts contacts(@PathVariable Long id) {
        return contactService.getContacts(id);
    }

    @PostMapping("/{id}/volunteer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("isAuthenticated()")
    public void volunteer(@PathVariable Long id, @Valid @RequestBody VolunteerOfferRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        CrisisResponse crisis = crisisService.get(id);
        emailService.requireVerifiedSender(user);
        emailService.notifyOrgsOfVolunteerOffer(
                id, crisis.name(), crisis.type().name(), crisis.severity().name(), crisis.location(),
                user.getFullName(), user.getEmail(),
                req.message(), req.skills(), req.capacity(), req.selectedOrgEmails());
    }

    @PostMapping("/volunteer/direct")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("isAuthenticated()")
    public void volunteerDirect(@Valid @RequestBody DirectVolunteerRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        emailService.requireVerifiedSender(user);
        emailService.notifyOrgsOfVolunteerOffer(
                null, req.crisisName(), req.crisisType(), req.severity(), req.crisisLocation(),
                user.getFullName(), user.getEmail(),
                req.message(), req.skills(), req.capacity(), req.selectedOrgEmails());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        crisisService.delete(id);
    }
}
