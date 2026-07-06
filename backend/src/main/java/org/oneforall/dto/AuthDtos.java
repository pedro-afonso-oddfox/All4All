package org.oneforall.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.oneforall.domain.enums.Role;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8, max = 100)
            @Pattern(regexp = ".*[A-Za-z].*", message = "Password must contain at least one letter")
            @Pattern(regexp = ".*[0-9!@#$%^&*].*", message = "Password must contain a number or special character")
            String password,
            @NotBlank String fullName,
            @NotNull Role role,
            String phone,
            String organization,
            String location,
            @AssertTrue(message = "You must accept the terms and privacy policy to register")
            boolean consentGiven) {}

    public record LoginRequest(
            @Email @NotBlank String email,
            @NotBlank String password) {}

    public record AuthResponse(
            String token,
            Long userId,
            String email,
            String fullName,
            Role role,
            boolean emailVerified) {}

    public record ForgotPasswordRequest(
            @Email @NotBlank String email) {}

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 100) String newPassword) {}

    public record MessageResponse(String message) {}
}
