package org.oneforall.repository;

import org.oneforall.domain.Application;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByHelpRequestId(Long helpRequestId);

    List<Application> findByProviderId(Long providerId);

    boolean existsByHelpRequestIdAndProviderId(Long helpRequestId, Long providerId);
}
