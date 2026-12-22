package org.all4all.service;

import jakarta.persistence.EntityNotFoundException;
import org.all4all.domain.Deployment;
import org.all4all.domain.Provider;
import org.all4all.domain.Review;
import org.all4all.domain.User;
import org.all4all.domain.enums.DeploymentStatus;
import org.all4all.domain.enums.Role;
import org.all4all.dto.ReviewDtos.ReviewRequest;
import org.all4all.dto.ReviewDtos.ReviewResponse;
import org.all4all.repository.DeploymentRepository;
import org.all4all.repository.ProviderRepository;
import org.all4all.repository.ReviewRepository;
import org.all4all.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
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

        User author = currentUser();
        Provider provider = deployment.getProvider();
        if (provider == null) {
            throw new IllegalStateException("Team deployments cannot be reviewed");
        }
        User requester = deployment.getHelpRequest().getRequester();
        boolean isRequester = requester != null && requester.getId().equals(author.getId());
        boolean isStaff = author.getRole() == Role.ADMIN || author.getRole() == Role.COORDINATOR;
        boolean isSelf = provider.getUser() != null && provider.getUser().getId().equals(author.getId());
        if (isSelf || !(isRequester || isStaff)) {
            throw new AccessDeniedException("Only the requester or a coordinator can review a deployment");
        }

        Review review = new Review();
        review.setDeployment(deployment);
        review.setProvider(provider);
        review.setAuthor(author);
        review.setRating(req.rating());
        review.setComment(req.comment());
        reviewRepository.save(review);

        updateProviderRating(provider.getId(), req.rating());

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
