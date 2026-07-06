package org.oneforall.repository;

import org.oneforall.domain.Team;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {
    List<Team> findByCrisisId(Long crisisId);

    List<Team> findByCoordinatorId(Long coordinatorId);
}
