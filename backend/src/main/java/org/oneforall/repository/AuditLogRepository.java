package org.oneforall.repository;

import org.oneforall.domain.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findByEntityTypeAndEntityIdOrderByOccurredAtDesc(String entityType, Long entityId);
    List<AuditLog> findByActorEmailOrderByOccurredAtDesc(String actorEmail);
}
