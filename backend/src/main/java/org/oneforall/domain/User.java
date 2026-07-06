package org.oneforall.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.oneforall.domain.enums.Role;

import java.time.Instant;

/** An authenticated account. The {@link Role} determines what they can do in the marketplace. */
@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    private String phone;

    private String organization;

    private String location;

    private Double latitude;

    private Double longitude;

    // ── Email verification ────────────────────────────────────────────────────
    private boolean emailVerified = false;

    @Column(unique = true)
    private String emailVerificationToken;

    private Instant emailVerificationExpiry;

    // ── Password reset ────────────────────────────────────────────────────────
    @Column(unique = true)
    private String passwordResetToken;

    private Instant passwordResetExpiry;

    // ── Account lockout ───────────────────────────────────────────────────────
    private int failedLoginAttempts = 0;

    private Instant lockedUntil;

    // ── GDPR consent ─────────────────────────────────────────────────────────
    private Instant consentGivenAt;

    private String consentIpAddress;

    // ── Soft-delete flag for GDPR right to erasure ────────────────────────────
    private boolean deleted = false;
}
