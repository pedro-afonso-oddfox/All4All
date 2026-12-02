package org.all4all.repository;

import org.all4all.domain.Resource;
import org.all4all.domain.enums.ResourceCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResourceRepository extends JpaRepository<Resource, Long> {
    List<Resource> findByAvailableTrue();

    List<Resource> findByCategory(ResourceCategory category);

    List<Resource> findByCategoryAndAvailableTrue(ResourceCategory category);
}
