package org.oneforall.web;

import org.oneforall.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /** GDPR right to erasure — soft-deletes account and anonymises personal data. */
    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(Authentication auth) {
        userService.deleteAccount(auth.getName());
    }

    /** GDPR right to portability — returns all stored personal data as a JSON object. */
    @GetMapping("/me/export")
    public Map<String, Object> exportData(Authentication auth) {
        return userService.exportData(auth.getName());
    }
}
