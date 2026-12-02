package org.all4all.repository;

import org.all4all.domain.Team;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {
    List<Team> findByCrisisId(Long crisisId);

    List<Team> findByCoordinatorId(Long coordinatorId);
}
