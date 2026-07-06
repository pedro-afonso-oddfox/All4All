package org.oneforall.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Immutable audit record written whenever a coordinator changes a resource or donation status. */
@Entity
@Table(name = "audit_logs", indexes = {
        @Index(name = "idx_audit_entity", columnList = "entityType,entityId"),
        @Index(name = "idx_audit_actor",  columnList = "actorEmail")
})
@Getter
@Setter
@NoArgsConstructor
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private Instant occurredAt = Instant.now();

    /** "DONATION", "DEPLOYMENT", "APPLICATION", "CRISIS", etc. */
    @Column(nullable = false, updatable = false)
    private String entityType;

    @Column(nullable = false, updatable = false)
    private Long entityId;

    /** The action performed, e.g. "STATUS_CHANGED", "CREATED", "DELETED". */
    @Column(nullable = false, updatable = false)
    private String action;

    @Column(updatable = false)
    private String previousValue;

    @Column(updatable = false)
    private String newValue;

    /** Email of the authenticated user who triggered the change. */
    @Column(nullable = false, updatable = false)
    private String actorEmail;

    @Column(length = 500, updatable = false)
    private String note;
}
