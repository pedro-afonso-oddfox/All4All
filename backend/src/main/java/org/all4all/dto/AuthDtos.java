package org.all4all.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.all4all.domain.enums.Role;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @Email @NotBlank @Size(max = 255) String email,
            @NotBlank @Size(min = 8, max = 72)
            @Pattern(regexp = ".*[A-Za-z].*", message = "Password must contain at least one letter")
            @Pattern(regexp = ".*[0-9!@#$%^&*].*", message = "Password must contain a number or special character")
            String password,
            @NotBlank @Size(max = 255) String fullName,
            @NotNull Role role,
            @Size(max = 50) String phone,
            @Size(max = 255) String organization,
            @Size(max = 255) String location,
            @AssertTrue(message = "You must accept the terms and privacy policy to register")
            boolean consentGiven) {}

    public record LoginRequest(
            @Email @NotBlank @Size(max = 255) String email,
            @NotBlank @Size(max = 1000) String password) {}

    public record AuthResponse(
            String token,
            Long userId,
            String email,
            String fullName,
            Role role,
            boolean emailVerified) {}

    public record ForgotPasswordRequest(
            @Email @NotBlank @Size(max = 255) String email) {}

    public record ResetPasswordRequest(
            @NotBlank @Size(max = 200) String token,
            @NotBlank @Size(min = 8, max = 72)
            @Pattern(regexp = ".*[A-Za-z].*", message = "Password must contain at least one letter")
            @Pattern(regexp = ".*[0-9!@#$%^&*].*", message = "Password must contain a number or special character")
            String newPassword) {}

    public record MessageResponse(String message) {}
}
