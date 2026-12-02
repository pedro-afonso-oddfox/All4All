package org.all4all.repository;

import org.all4all.domain.Deployment;
import org.all4all.domain.enums.DeploymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeploymentRepository extends JpaRepository<Deployment, Long> {
    List<Deployment> findByHelpRequestId(Long helpRequestId);

    List<Deployment> findByProviderId(Long providerId);

    List<Deployment> findByStatus(DeploymentStatus status);
}
