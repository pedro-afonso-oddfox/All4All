package org.oneforall.repository;

import org.oneforall.domain.HelpRequest;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HelpRequestRepository extends JpaRepository<HelpRequest, Long> {
    List<HelpRequest> findByStatus(RequestStatus status);

    List<HelpRequest> findByCategory(NeedCategory category);

    List<HelpRequest> findByCrisisId(Long crisisId);

    List<HelpRequest> findByRequesterId(Long requesterId);
}
