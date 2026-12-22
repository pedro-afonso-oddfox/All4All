package org.all4all.service;

import jakarta.persistence.EntityNotFoundException;
import org.all4all.domain.Application;
import org.all4all.domain.Provider;
import org.all4all.domain.User;
import org.all4all.domain.enums.ApplicationStatus;
import org.all4all.dto.ApplicationDtos.ApplyRequest;
import org.all4all.dto.ApplicationDtos.ApplicationResponse;
import org.all4all.repository.ApplicationRepository;
import org.all4all.repository.ProviderRepository;
import org.all4all.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final HelpRequestService helpRequestService;
    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    public ApplicationService(ApplicationRepository applicationRepository,
                               HelpRequestService helpRequestService,
                               ProviderRepository providerRepository,
                               UserRepository userRepository,
                               EmailService emailService) {
        this.applicationRepository = applicationRepository;
        this.helpRequestService = helpRequestService;
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    public ApplicationResponse apply(Long helpRequestId, ApplyRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
        emailService.requireVerifiedSender(user);
        Provider provider = providerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new IllegalStateException("No provider profile — create one first"));

        if (applicationRepository.existsByHelpRequestIdAndProviderId(helpRequestId, provider.getId())) {
            throw new IllegalStateException("Already applied to this help request");
        }
        Application app = new Application();
        app.setHelpRequest(helpRequestService.require(helpRequestId));
        app.setProvider(provider);
        app.setMessage(req.message());
        app.setProposedCapacity(req.proposedCapacity() != null ? req.proposedCapacity() : 1);
        Application saved = applicationRepository.save(app);
        // Load crisis while transaction is open — lazy proxy becomes safe to pass to async thread
        emailService.notifyOrgsOfApplication(saved, user, saved.getHelpRequest().getCrisis(), req.selectedOrgEmails());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> findByHelpRequest(Long helpRequestId) {
        return applicationRepository.findByHelpRequestId(helpRequestId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> findByCurrentProvider() {
        Provider provider = requireCurrentProvider();
        return applicationRepository.findByProviderId(provider.getId()).stream().map(this::toResponse).toList();
    }

    public ApplicationResponse updateStatus(Long id, ApplicationStatus status) {
        Application app = applicationRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Application not found: " + id));
        app.setStatus(status);
        return toResponse(applicationRepository.save(app));
    }

    ApplicationResponse toResponse(Application a) {
        return new ApplicationResponse(
                a.getId(),
                a.getHelpRequest().getId(),
                a.getProvider().getId(),
                a.getProvider().getDisplayName(),
                a.getStatus(),
                a.getMessage(),
                a.getProposedCapacity());
    }

    private Provider requireCurrentProvider() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
        return providerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new IllegalStateException("No provider profile — create one first"));
    }
}
