package org.all4all.service;

import jakarta.servlet.http.HttpServletRequest;
import org.all4all.domain.User;
import org.all4all.domain.enums.Role;
import org.all4all.dto.AuthDtos.AuthResponse;
import org.all4all.dto.AuthDtos.ForgotPasswordRequest;
import org.all4all.dto.AuthDtos.LoginRequest;
import org.all4all.dto.AuthDtos.MessageResponse;
import org.all4all.dto.AuthDtos.RegisterRequest;
import org.all4all.dto.AuthDtos.ResetPasswordRequest;
import org.all4all.repository.UserRepository;
import org.all4all.security.ClientIp;
import org.all4all.security.Hashes;
import org.all4all.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Set;

@Service
@Transactional
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCKOUT_MINUTES = 15;
    private static final int VERIFY_TOKEN_HOURS = 24;
    private static final int RESET_TOKEN_HOURS = 1;
    /** Minimum gap between two emails of the same kind to one address. */
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    /** ADMIN and COORDINATOR are granted by the platform, never chosen at sign-up. */
    private static final Set<Role> SELF_SERVICE_ROLES = Set.of(Role.PROVIDER, Role.REQUESTER, Role.DONOR);
    private static final String LOGIN_FAILED = "Invalid credentials, or account temporarily locked. "
            + "After " + MAX_FAILED_ATTEMPTS + " failed attempts, wait " + LOCKOUT_MINUTES + " minutes.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final String frontendUrl;
    /** Compared against when the email is unknown, so both cases take the same time. */
    private final String dummyHash;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       EmailService emailService,
                       @Value("${allforall.app.frontend-url:http://localhost:3000}") String frontendUrl) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailService = emailService;
        this.frontendUrl = frontendUrl;
        this.dummyHash = passwordEncoder.encode(Hashes.randomToken());
    }

    public AuthResponse register(RegisterRequest req, HttpServletRequest httpRequest) {
        if (!SELF_SERVICE_ROLES.contains(req.role())) {
            throw new IllegalArgumentException("This role cannot be chosen at registration");
        }
        if (userRepository.existsByEmail(req.email())) {
            throw new IllegalArgumentException("Email already registered");
        }

        User user = new User();
        user.setEmail(req.email());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName());
        user.setRole(req.role());
        user.setPhone(req.phone());
        user.setOrganization(req.organization());
        user.setLocation(req.location());

        // GDPR consent
        user.setConsentGivenAt(Instant.now());
        user.setConsentIpAddress(httpRequest != null ? ClientIp.resolve(httpRequest) : null);

        // Email verification token
        String token = Hashes.randomToken();
        user.setEmailVerificationToken(Hashes.sha256(token));
        user.setEmailVerificationExpiry(Instant.now().plus(VERIFY_TOKEN_HOURS, ChronoUnit.HOURS));

        userRepository.save(user);

        String verifyUrl = frontendUrl + "/verify-email?token=" + token;
        emailService.sendEmailVerification(user.getFullName(), user.getEmail(), verifyUrl);

        return toResponse(user);
    }

    // Failed attempts must be saved even though the request ends in an exception
    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmail(req.email()).filter(u -> !u.isDeleted()).orElse(null);
        boolean passwordMatches = passwordEncoder.matches(
                req.password(), user != null ? user.getPasswordHash() : dummyHash);

        if (user == null || isLocked(user)) {
            throw new IllegalArgumentException(LOGIN_FAILED);
        }

        if (!passwordMatches) {
            int attempts = user.getFailedLoginAttempts() + 1;
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(LOCKOUT_MINUTES, ChronoUnit.MINUTES));
                attempts = 0;
            }
            user.setFailedLoginAttempts(attempts);
            userRepository.save(user);
            throw new IllegalArgumentException(LOGIN_FAILED);
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        return toResponse(user);
    }

    public MessageResponse verifyEmail(String token) {
        User user = userRepository.findByEmailVerificationToken(Hashes.sha256(token))
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired verification link."));

        if (user.getEmailVerificationExpiry() == null || Instant.now().isAfter(user.getEmailVerificationExpiry())) {
            throw new IllegalArgumentException("Verification link has expired — please request a new one.");
        }

        user.setEmailVerified(true);
        user.setEmailVerificationToken(null);
        user.setEmailVerificationExpiry(null);
        userRepository.save(user);

        return new MessageResponse("Email verified successfully. You can now sign in.");
    }

    public MessageResponse resendVerification(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            if (!user.isEmailVerified() && !user.isDeleted()
                    && !sentRecently(user.getEmailVerificationExpiry(), VERIFY_TOKEN_HOURS)) {
                String token = Hashes.randomToken();
                user.setEmailVerificationToken(Hashes.sha256(token));
                user.setEmailVerificationExpiry(Instant.now().plus(VERIFY_TOKEN_HOURS, ChronoUnit.HOURS));
                userRepository.save(user);
                String verifyUrl = frontendUrl + "/verify-email?token=" + token;
                emailService.sendEmailVerification(user.getFullName(), user.getEmail(), verifyUrl);
            }
        });
        // Always return success to prevent email enumeration
        return new MessageResponse("If that email exists and is unverified, a new link has been sent.");
    }

    public MessageResponse forgotPassword(ForgotPasswordRequest req) {
        userRepository.findByEmail(req.email()).ifPresent(user -> {
            if (!user.isDeleted() && !sentRecently(user.getPasswordResetExpiry(), RESET_TOKEN_HOURS)) {
                String token = Hashes.randomToken();
                user.setPasswordResetToken(Hashes.sha256(token));
                user.setPasswordResetExpiry(Instant.now().plus(RESET_TOKEN_HOURS, ChronoUnit.HOURS));
                userRepository.save(user);
                String resetUrl = frontendUrl + "/reset-password?token=" + token;
                emailService.sendPasswordReset(user.getFullName(), user.getEmail(), resetUrl);
            }
        });
        return new MessageResponse("If that email is registered, a password reset link has been sent.");
    }

    public MessageResponse resetPassword(ResetPasswordRequest req) {
        User user = userRepository.findByPasswordResetToken(Hashes.sha256(req.token()))
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset link."));

        if (user.getPasswordResetExpiry() == null || Instant.now().isAfter(user.getPasswordResetExpiry())) {
            throw new IllegalArgumentException("Password reset link has expired — please request a new one.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setPasswordResetToken(null);
        user.setPasswordResetExpiry(null);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        return new MessageResponse("Password reset successfully. You can now sign in with your new password.");
    }

    private AuthResponse toResponse(User user) {
        String token = jwtService.generateToken(user.getEmail(), user.getRole().name(), user.getPasswordHash());
        return new AuthResponse(token, user.getId(), user.getEmail(), user.getFullName(),
                user.getRole(), user.isEmailVerified());
    }

    private static boolean isLocked(User user) {
        return user.getLockedUntil() != null && Instant.now().isBefore(user.getLockedUntil());
    }

    /** A token's issue time is its expiry minus its lifetime. */
    private static boolean sentRecently(Instant expiry, int lifetimeHours) {
        return expiry != null && expiry.minus(lifetimeHours, ChronoUnit.HOURS)
                .plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(Instant.now());
    }
}
