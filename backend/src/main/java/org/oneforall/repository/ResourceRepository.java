package org.oneforall.repository;

import org.oneforall.domain.Resource;
import org.oneforall.domain.enums.ResourceCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResourceRepository extends JpaRepository<Resource, Long> {
    List<Resource> findByAvailableTrue();

    List<Resource> findByCategory(ResourceCategory category);

    List<Resource> findByCategoryAndAvailableTrue(ResourceCategory category);
}
