package org.oneforall.service;

import org.oneforall.domain.Donation;
import org.oneforall.repository.DonationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Runs daily and sends a 7-day impact follow-up email to donors whose donations
 * were pledged at least 7 days ago and haven't yet received an impact receipt.
 */
@Component
public class ImpactReceiptScheduler {

    private static final Logger log = LoggerFactory.getLogger(ImpactReceiptScheduler.class);

    private final DonationRepository donationRepository;
    private final EmailService emailService;

    public ImpactReceiptScheduler(DonationRepository donationRepository, EmailService emailService) {
        this.donationRepository = donationRepository;
        this.emailService = emailService;
    }

    @Scheduled(cron = "0 0 8 * * *") // every day at 08:00
    @Transactional
    public void sendPendingImpactReceipts() {
        Instant cutoff = Instant.now().minus(7, ChronoUnit.DAYS);
        List<Donation> pending = donationRepository.findPendingImpactReceipts(cutoff);

        if (pending.isEmpty()) return;
        log.info("Sending impact receipts for {} donations", pending.size());

        for (Donation donation : pending) {
            try {
                String donorName  = donation.getDonor().getFullName();
                String donorEmail = donation.getDonor().getEmail();
                String crisisName = donation.getCrisis() != null ? donation.getCrisis().getName() : "your chosen cause";
                String impactNote = donation.getImpactSummary();

                emailService.sendImpactReceipt(donorName, donorEmail, crisisName, impactNote, donation.getStatus().name());
                donation.setImpactReceiptSent(true);
                donationRepository.save(donation);
            } catch (Exception e) {
                log.warn("Failed to send impact receipt for donation {}: {}", donation.getId(), e.getMessage());
            }
        }
    }
}
