package org.oneforall.repository;

import org.oneforall.domain.Donation;
import org.oneforall.domain.enums.DonationStatus;
import org.oneforall.domain.enums.DonationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public interface DonationRepository extends JpaRepository<Donation, Long> {
    List<Donation> findByStatus(DonationStatus status);

    List<Donation> findByType(DonationType type);

    List<Donation> findByDonorId(Long donorId);

    List<Donation> findByCrisisId(Long crisisId);

    @Query("SELECT COALESCE(SUM(d.amount), 0) FROM Donation d WHERE d.type = 'MONETARY' AND d.status <> 'CANCELLED'")
    BigDecimal sumMonetaryDonations();

    /** Donations pledged more than 7 days ago that haven't had a follow-up impact receipt sent yet. */
    @Query("SELECT d FROM Donation d WHERE d.impactReceiptSent = false AND d.createdAt <= :cutoff AND d.status <> 'CANCELLED'")
    List<Donation> findPendingImpactReceipts(Instant cutoff);
}
