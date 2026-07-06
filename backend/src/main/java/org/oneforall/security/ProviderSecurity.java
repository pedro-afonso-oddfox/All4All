package org.oneforall.security;

import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** SpEL security bean used in @PreAuthorize expressions: @providerSecurity.isOwner(id) */
@Component("providerSecurity")
public class ProviderSecurity {

    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;

    public ProviderSecurity(ProviderRepository providerRepository, UserRepository userRepository) {
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
    }

    public boolean isOwner(Long providerId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .flatMap(u -> providerRepository.findByUserId(u.getId()))
                .map(p -> p.getId().equals(providerId))
                .orElse(false);
    }
}
