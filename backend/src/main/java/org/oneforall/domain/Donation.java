package org.oneforall.domain;

import jakarta.persistence.Column;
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
import org.oneforall.domain.enums.DonationStatus;
import org.oneforall.domain.enums.DonationType;
import org.oneforall.domain.enums.ResourceCategory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** A donor's contribution — money or goods — tracked from pledge through distribution. */
@Entity
@Table(name = "donations")
@Getter
@Setter
@NoArgsConstructor
public class Donation extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "donor_id", nullable = false)
    private User donor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DonationType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DonationStatus status = DonationStatus.PLEDGED;

    // --- MONETARY ---
    private BigDecimal amount;

    private String currency;

    // --- GOODS ---
    private String itemName;

    @Enumerated(EnumType.STRING)
    private ResourceCategory itemCategory;

    private Integer quantity;

    private String unit;

    // --- earmarking / logistics ---
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "crisis_id")
    private Crisis crisis;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "help_request_id")
    private HelpRequest helpRequest;

    /** Team responsible for distributing this donation, once allocated. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "distributed_by_team_id")
    private Team distributedBy;

    @Column(length = 1000)
    private String note;

    /** When the receiving org submitted an impact report for this donation. */
    private LocalDateTime impactReportedAt;

    /** Brief summary from the receiving org describing how this donation was used. */
    @Column(length = 2000)
    private String impactSummary;

    /** Whether the 7-day follow-up impact receipt email has been sent to the donor. */
    private boolean impactReceiptSent = false;
}
