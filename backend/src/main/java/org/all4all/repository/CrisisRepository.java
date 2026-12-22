package org.all4all.repository;

import org.all4all.domain.Crisis;
import org.all4all.domain.enums.CrisisStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CrisisRepository extends JpaRepository<Crisis, Long> {
    List<Crisis> findByStatus(CrisisStatus status);
    Optional<Crisis> findFirstByNameIgnoreCase(String name);
}
