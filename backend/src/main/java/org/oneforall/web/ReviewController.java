package org.oneforall.web;

import jakarta.validation.Valid;
import org.oneforall.dto.ReviewDtos.ReviewRequest;
import org.oneforall.dto.ReviewDtos.ReviewResponse;
import org.oneforall.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("isAuthenticated()")
    public ReviewResponse create(@Valid @RequestBody ReviewRequest req) {
        return reviewService.create(req);
    }

    @GetMapping("/providers/{providerId}")
    public List<ReviewResponse> byProvider(@PathVariable Long providerId) {
        return reviewService.findByProvider(providerId);
    }
}
