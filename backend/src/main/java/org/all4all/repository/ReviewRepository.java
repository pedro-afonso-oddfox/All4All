package org.all4all.repository;

import org.all4all.domain.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProviderId(Long providerId);

    boolean existsByDeploymentId(Long deploymentId);
}
