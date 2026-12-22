package org.all4all.service;

import jakarta.persistence.EntityNotFoundException;
import org.all4all.domain.Provider;
import org.all4all.domain.User;
import org.all4all.dto.ProviderDtos.ProviderRequest;
import org.all4all.dto.ProviderDtos.ProviderResponse;
import org.all4all.repository.ProviderRepository;
import org.all4all.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ProviderService {

    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;

    public ProviderService(ProviderRepository providerRepository, UserRepository userRepository) {
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
    }

    public ProviderResponse createProfile(ProviderRequest req) {
        User user = currentUser();
        if (providerRepository.findByUserId(user.getId()).isPresent()) {
            throw new IllegalStateException("Provider profile already exists for this account");
        }
        Provider p = new Provider();
        p.setUser(user);
        apply(p, req);
        return toResponse(providerRepository.save(p));
    }

    @Transactional(readOnly = true)
    public List<ProviderResponse> findAll() {
        return providerRepository.findAll().stream().map(this::toPublicResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ProviderResponse> findAvailable() {
        return providerRepository.findByAvailableTrue().stream().map(this::toPublicResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProviderResponse get(Long id) {
        return toPublicResponse(require(id));
    }

    @Transactional(readOnly = true)
    public ProviderResponse getByCurrentUser() {
        User user = currentUser();
        return toResponse(providerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new EntityNotFoundException("No provider profile for current user")));
    }

    public ProviderResponse update(Long id, ProviderRequest req) {
        Provider p = require(id);
        apply(p, req);
        return toResponse(providerRepository.save(p));
    }

    Provider require(Long id) {
        return providerRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + id));
    }

    /** Profiles are readable without an account, so the licence number stays out of them. */
    private ProviderResponse toPublicResponse(Provider p) {
        return toResponse(p, null);
    }

    private ProviderResponse toResponse(Provider p) {
        return toResponse(p, p.getLicenseNumber());
    }

    private ProviderResponse toResponse(Provider p, String licenseNumber) {
        return new ProviderResponse(
                p.getId(),
                p.getUser() != null ? p.getUser().getId() : null,
                p.getDisplayName(),
                p.getCategories(),
                p.getSkills(),
                p.getCapacity(),
                p.isAvailable(),
                p.getLocation(),
                p.getBio(),
                p.getRatingAvg(),
                p.getRatingCount(),
                p.getVerificationTier(),
                p.getLinkedinUrl(),
                licenseNumber);
    }

    private void apply(Provider p, ProviderRequest req) {
        p.setDisplayName(req.displayName());
        if (req.categories() != null) p.setCategories(req.categories());
        if (req.skills() != null) p.setSkills(req.skills());
        if (req.capacity() != null) p.setCapacity(req.capacity());
        if (req.available() != null) p.setAvailable(req.available());
        p.setLocation(req.location());
        p.setLatitude(req.latitude());
        p.setLongitude(req.longitude());
        p.setBio(req.bio());
        if (req.linkedinUrl() != null) p.setLinkedinUrl(req.linkedinUrl());
        if (req.licenseNumber() != null) p.setLicenseNumber(req.licenseNumber());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
    }
}
