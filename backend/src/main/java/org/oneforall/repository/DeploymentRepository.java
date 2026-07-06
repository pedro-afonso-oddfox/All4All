package org.oneforall.repository;

import org.oneforall.domain.Deployment;
import org.oneforall.domain.enums.DeploymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeploymentRepository extends JpaRepository<Deployment, Long> {
    List<Deployment> findByHelpRequestId(Long helpRequestId);

    List<Deployment> findByProviderId(Long providerId);

    List<Deployment> findByStatus(DeploymentStatus status);
}
