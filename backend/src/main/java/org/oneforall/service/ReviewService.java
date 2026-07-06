package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.Deployment;
import org.oneforall.domain.Review;
import org.oneforall.domain.User;
import org.oneforall.domain.enums.DeploymentStatus;
import org.oneforall.dto.ReviewDtos.ReviewRequest;
import org.oneforall.dto.ReviewDtos.ReviewResponse;
import org.oneforall.repository.DeploymentRepository;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.ReviewRepository;
import org.oneforall.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final DeploymentRepository deploymentRepository;
    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;

    public ReviewService(ReviewRepository reviewRepository, DeploymentRepository deploymentRepository,
                         ProviderRepository providerRepository, UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.deploymentRepository = deploymentRepository;
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
    }

    public ReviewResponse create(ReviewRequest req) {
        Deployment deployment = deploymentRepository.findById(req.deploymentId())
                .orElseThrow(() -> new EntityNotFoundException("Deployment not found: " + req.deploymentId()));

        if (deployment.getStatus() != DeploymentStatus.COMPLETED) {
            throw new IllegalStateException("Can only review a COMPLETED deployment");
        }
        if (reviewRepository.existsByDeploymentId(req.deploymentId())) {
            throw new IllegalStateException("Deployment already reviewed");
        }

        Review review = new Review();
        review.setDeployment(deployment);
        review.setProvider(deployment.getProvider());
        review.setAuthor(currentUser());
        review.setRating(req.rating());
        review.setComment(req.comment());
        reviewRepository.save(review);

        updateProviderRating(deployment.getProvider().getId(), req.rating());

        return toResponse(review);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> findByProvider(Long providerId) {
        return reviewRepository.findByProviderId(providerId).stream().map(this::toResponse).toList();
    }

    private void updateProviderRating(Long providerId, int newRating) {
        providerRepository.findById(providerId).ifPresent(p -> {
            double total = p.getRatingAvg() * p.getRatingCount() + newRating;
            int count = p.getRatingCount() + 1;
            p.setRatingCount(count);
            p.setRatingAvg(total / count);
            providerRepository.save(p);
        });
    }

    ReviewResponse toResponse(Review r) {
        return new ReviewResponse(
                r.getId(),
                r.getDeployment().getId(),
                r.getProvider() != null ? r.getProvider().getId() : null,
                r.getAuthor().getId(),
                r.getRating(),
                r.getComment());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
    }
}
