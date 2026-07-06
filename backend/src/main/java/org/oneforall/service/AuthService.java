package org.oneforall.service;

import jakarta.servlet.http.HttpServletRequest;
import org.oneforall.domain.User;
import org.oneforall.dto.AuthDtos.AuthResponse;
import org.oneforall.dto.AuthDtos.ForgotPasswordRequest;
import org.oneforall.dto.AuthDtos.LoginRequest;
import org.oneforall.dto.AuthDtos.MessageResponse;
import org.oneforall.dto.AuthDtos.RegisterRequest;
import org.oneforall.dto.AuthDtos.ResetPasswordRequest;
import org.oneforall.repository.UserRepository;
import org.oneforall.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
@Transactional
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCKOUT_MINUTES = 15;
    private static final int VERIFY_TOKEN_HOURS = 24;
    private static final int RESET_TOKEN_HOURS = 1;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final String frontendUrl;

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
    }

    public AuthResponse register(RegisterRequest req, HttpServletRequest httpRequest) {
        if (userRepository.existsByEmail(req.email())) {
            throw new IllegalArgumentException("Email already registered: " + req.email());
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
        user.setConsentIpAddress(resolveIp(httpRequest));

        // Email verification token
        String token = UUID.randomUUID().toString();
        user.setEmailVerificationToken(token);
        user.setEmailVerificationExpiry(Instant.now().plus(VERIFY_TOKEN_HOURS, ChronoUnit.HOURS));

        userRepository.save(user);

        String verifyUrl = frontendUrl + "/verify-email?token=" + token;
        emailService.sendEmailVerification(user.getFullName(), user.getEmail(), verifyUrl);

        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmail(req.email())
                .orElseThrow(() -> new IllegalArgumentException("Invalid credentials"));

        if (user.isDeleted()) {
            throw new IllegalArgumentException("Invalid credentials");
        }

        // Check account lockout
        if (user.getLockedUntil() != null && Instant.now().isBefore(user.getLockedUntil())) {
            long secondsLeft = Instant.now().until(user.getLockedUntil(), ChronoUnit.SECONDS);
            throw new IllegalArgumentException(
                    "Account temporarily locked — try again in " + Math.ceil(secondsLeft / 60.0) + " minute(s).");
        }

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            // Increment failed attempts and potentially lock account
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(LOCKOUT_MINUTES, ChronoUnit.MINUTES));
                user.setFailedLoginAttempts(0);
                userRepository.save(user);
                throw new IllegalArgumentException(
                        "Too many failed attempts — account locked for " + LOCKOUT_MINUTES + " minutes.");
            }
            userRepository.save(user);
            throw new IllegalArgumentException("Invalid credentials");
        }

        // Successful login — reset counters
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        return toResponse(user);
    }

    public MessageResponse verifyEmail(String token) {
        User user = userRepository.findByEmailVerificationToken(token)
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
            if (!user.isEmailVerified() && !user.isDeleted()) {
                String token = UUID.randomUUID().toString();
                user.setEmailVerificationToken(token);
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
            if (!user.isDeleted()) {
                String token = UUID.randomUUID().toString();
                user.setPasswordResetToken(token);
                user.setPasswordResetExpiry(Instant.now().plus(RESET_TOKEN_HOURS, ChronoUnit.HOURS));
                userRepository.save(user);
                String resetUrl = frontendUrl + "/reset-password?token=" + token;
                emailService.sendPasswordReset(user.getFullName(), user.getEmail(), resetUrl);
            }
        });
        return new MessageResponse("If that email is registered, a password reset link has been sent.");
    }

    public MessageResponse resetPassword(ResetPasswordRequest req) {
        User user = userRepository.findByPasswordResetToken(req.token())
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
        String token = jwtService.generateToken(user.getEmail(), user.getRole().name());
        return new AuthResponse(token, user.getId(), user.getEmail(), user.getFullName(),
                user.getRole(), user.isEmailVerified());
    }

    private String resolveIp(HttpServletRequest request) {
        if (request == null) return null;
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) return forwarded.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}
