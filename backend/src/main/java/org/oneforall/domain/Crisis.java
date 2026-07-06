package org.oneforall.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.oneforall.domain.enums.CrisisStatus;
import org.oneforall.domain.enums.CrisisType;
import org.oneforall.domain.enums.Severity;

import java.time.LocalDate;

/** A crisis event that needs are raised against. */
@Entity
@Table(name = "crises")
@Getter
@Setter
@NoArgsConstructor
public class Crisis extends BaseEntity {

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CrisisType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Severity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CrisisStatus status = CrisisStatus.ACTIVE;

    private String location;

    private Double latitude;

    private Double longitude;

    @Column(length = 2000)
    private String description;

    private LocalDate startedOn;

    /** Name of the authoritative source (e.g. "OCHA", "GDACS", "WHO"). */
    private String sourceName;

    /** URL to the original source report. */
    @Column(length = 1000)
    private String sourceUrl;

    /** True when cross-validated against 2+ independent authoritative sources. */
    private boolean verified = false;
}
