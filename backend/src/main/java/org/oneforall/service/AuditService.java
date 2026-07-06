package org.oneforall.service;

import org.oneforall.domain.AuditLog;
import org.oneforall.repository.AuditLogRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    /** Records a status change on any entity. Runs in its own transaction so it always commits. */
    @Async
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logStatusChange(String entityType, Long entityId,
                                String previousStatus, String newStatus,
                                String actorEmail, String note) {
        AuditLog entry = new AuditLog();
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setAction("STATUS_CHANGED");
        entry.setPreviousValue(previousStatus);
        entry.setNewValue(newStatus);
        entry.setActorEmail(actorEmail != null ? actorEmail : "system");
        entry.setNote(note);
        auditLogRepository.save(entry);
    }

    @Async
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logCreated(String entityType, Long entityId, String actorEmail) {
        AuditLog entry = new AuditLog();
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setAction("CREATED");
        entry.setActorEmail(actorEmail != null ? actorEmail : "system");
        auditLogRepository.save(entry);
    }
}
