package org.oneforall.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.RequestStatus;
import org.oneforall.domain.enums.Urgency;

import java.util.HashSet;
import java.util.Set;

/** A posted need — the "job" in the marketplace feed. */
@Entity
@Table(name = "help_requests")
@Getter
@Setter
@NoArgsConstructor
public class HelpRequest extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "crisis_id")
    private Crisis crisis;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_id")
    private User requester;

    @Column(nullable = false)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NeedCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Urgency urgency = Urgency.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RequestStatus status = RequestStatus.OPEN;

    @Column(length = 2000)
    private String description;

    /** How many providers/teams are needed to fully satisfy this request. */
    private int quantityNeeded = 1;

    private int quantityFulfilled = 0;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "help_request_skills", joinColumns = @JoinColumn(name = "help_request_id"))
    @Column(name = "skill")
    private Set<String> requiredSkills = new HashSet<>();

    private String location;

    private Double latitude;

    private Double longitude;
}
