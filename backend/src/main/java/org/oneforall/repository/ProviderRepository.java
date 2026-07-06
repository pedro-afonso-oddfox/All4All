package org.oneforall.repository;

import org.oneforall.domain.Provider;
import org.oneforall.domain.enums.NeedCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProviderRepository extends JpaRepository<Provider, Long> {
    Optional<Provider> findByUserId(Long userId);

    List<Provider> findByAvailableTrue();

    /** Available providers whose served categories include the given category. */
    @Query("select p from Provider p join p.categories c where p.available = true and c = :category")
    List<Provider> findAvailableByCategory(@Param("category") NeedCategory category);
}
