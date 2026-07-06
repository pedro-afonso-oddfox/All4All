package org.oneforall.repository;

import org.oneforall.domain.Crisis;
import org.oneforall.domain.enums.CrisisStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CrisisRepository extends JpaRepository<Crisis, Long> {
    List<Crisis> findByStatus(CrisisStatus status);
    Optional<Crisis> findByNameIgnoreCase(String name);
}
