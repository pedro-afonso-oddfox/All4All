package org.oneforall.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.oneforall.dto.AuthDtos.AuthResponse;
import org.oneforall.dto.AuthDtos.ForgotPasswordRequest;
import org.oneforall.dto.AuthDtos.LoginRequest;
import org.oneforall.dto.AuthDtos.MessageResponse;
import org.oneforall.dto.AuthDtos.RegisterRequest;
import org.oneforall.dto.AuthDtos.ResetPasswordRequest;
import org.oneforall.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req, HttpServletRequest httpRequest) {
        return authService.register(req, httpRequest);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @GetMapping("/verify-email")
    public MessageResponse verifyEmail(@RequestParam String token) {
        return authService.verifyEmail(token);
    }

    @PostMapping("/resend-verification")
    public MessageResponse resendVerification(@RequestParam String email) {
        return authService.resendVerification(email);
    }

    @PostMapping("/forgot-password")
    public MessageResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        return authService.forgotPassword(req);
    }

    @PostMapping("/reset-password")
    public MessageResponse resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        return authService.resetPassword(req);
    }
}
