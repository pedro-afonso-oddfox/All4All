package org.all4all.repository;

import org.all4all.domain.HelpRequest;
import org.all4all.domain.enums.NeedCategory;
import org.all4all.domain.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HelpRequestRepository extends JpaRepository<HelpRequest, Long> {
    List<HelpRequest> findByStatus(RequestStatus status);

    List<HelpRequest> findByCategory(NeedCategory category);

    List<HelpRequest> findByCrisisId(Long crisisId);

    List<HelpRequest> findByRequesterId(Long requesterId);
}
