package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.Application;
import org.oneforall.domain.Provider;
import org.oneforall.domain.User;
import org.oneforall.domain.enums.ApplicationStatus;
import org.oneforall.dto.ApplicationDtos.ApplyRequest;
import org.oneforall.dto.ApplicationDtos.ApplicationResponse;
import org.oneforall.repository.ApplicationRepository;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.UserRepository;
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
