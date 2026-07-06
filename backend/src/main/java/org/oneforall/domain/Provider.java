package org.oneforall.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.VerificationTier;

import java.util.HashSet;
import java.util.Set;

/** A professional / team / organization that offers help — the "freelancer" profile. */
@Entity
@Table(name = "providers")
@Getter
@Setter
@NoArgsConstructor
public class Provider extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false)
    private String displayName;

    /** Categories of need this provider can serve. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "provider_categories", joinColumns = @JoinColumn(name = "provider_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "category")
    private Set<NeedCategory> categories = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "provider_skills", joinColumns = @JoinColumn(name = "provider_id"))
    @Column(name = "skill")
    private Set<String> skills = new HashSet<>();

    /** How many people/teams this provider can field at once. */
    private int capacity = 1;

    private boolean available = true;

    private String location;

    private Double latitude;

    private Double longitude;

    @Column(length = 2000)
    private String bio;

    private double ratingAvg = 0.0;

    private int ratingCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VerificationTier verificationTier = VerificationTier.SELF_REPORTED;

    @Column(length = 500)
    private String linkedinUrl;

    private String licenseNumber;
}
