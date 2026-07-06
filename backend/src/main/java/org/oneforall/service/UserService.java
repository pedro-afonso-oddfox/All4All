package org.oneforall.service;

import org.oneforall.domain.User;
import org.oneforall.repository.DonationRepository;
import org.oneforall.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final DonationRepository donationRepository;

    public UserService(UserRepository userRepository, DonationRepository donationRepository) {
        this.userRepository = userRepository;
        this.donationRepository = donationRepository;
    }

    /** GDPR right to erasure — anonymises personal data and marks the account deleted. */
    public void deleteAccount(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String placeholder = "deleted-" + user.getId();
        user.setEmail(placeholder + "@deleted.invalid");
        user.setFullName("Deleted User");
        user.setPasswordHash("[deleted]");
        user.setPhone(null);
        user.setOrganization(null);
        user.setLocation(null);
        user.setLatitude(null);
        user.setLongitude(null);
        user.setEmailVerificationToken(null);
        user.setPasswordResetToken(null);
        user.setConsentIpAddress(null);
        user.setDeleted(true);
        userRepository.save(user);
    }

    /** GDPR right to portability — returns all stored personal data. */
    @Transactional(readOnly = true)
    public Map<String, Object> exportData(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("exportedAt", Instant.now().toString());
        data.put("id", user.getId());
        data.put("email", user.getEmail());
        data.put("fullName", user.getFullName());
        data.put("role", user.getRole().name());
        data.put("phone", user.getPhone());
        data.put("organization", user.getOrganization());
        data.put("location", user.getLocation());
        data.put("emailVerified", user.isEmailVerified());
        data.put("consentGivenAt", user.getConsentGivenAt() != null ? user.getConsentGivenAt().toString() : null);
        data.put("accountCreatedAt", user.getCreatedAt() != null ? user.getCreatedAt().toString() : null);

        var donations = donationRepository.findByDonorId(user.getId()).stream()
                .map(d -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", d.getId());
                    row.put("type", d.getType().name());
                    row.put("status", d.getStatus().name());
                    row.put("amount", d.getAmount());
                    row.put("currency", d.getCurrency());
                    row.put("itemName", d.getItemName());
                    row.put("createdAt", d.getCreatedAt() != null ? d.getCreatedAt().toString() : null);
                    return row;
                }).toList();
        data.put("donations", donations);

        return data;
    }
}
