package org.oneforall.service;

import org.oneforall.domain.Donation;
import org.oneforall.domain.enums.CrisisStatus;
import org.oneforall.domain.enums.DeploymentStatus;
import org.oneforall.domain.enums.DonationStatus;
import org.oneforall.domain.enums.DonationType;
import org.oneforall.domain.enums.RequestStatus;
import org.oneforall.dto.TransparencyDtos.CrisisBreakdown;
import org.oneforall.dto.TransparencyDtos.TransparencyStats;
import org.oneforall.repository.CrisisRepository;
import org.oneforall.repository.DeploymentRepository;
import org.oneforall.repository.DonationRepository;
import org.oneforall.repository.HelpRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class TransparencyService {

    private final DonationRepository donationRepository;
    private final CrisisRepository crisisRepository;
    private final HelpRequestRepository helpRequestRepository;
    private final DeploymentRepository deploymentRepository;

    public TransparencyService(DonationRepository donationRepository,
                               CrisisRepository crisisRepository,
                               HelpRequestRepository helpRequestRepository,
                               DeploymentRepository deploymentRepository) {
        this.donationRepository = donationRepository;
        this.crisisRepository = crisisRepository;
        this.helpRequestRepository = helpRequestRepository;
        this.deploymentRepository = deploymentRepository;
    }

    public TransparencyStats getStats() {
        List<Donation> all = donationRepository.findAll();
        List<Donation> active = all.stream()
                .filter(d -> d.getStatus() != DonationStatus.CANCELLED)
                .toList();

        long total = active.size();
        BigDecimal totalAmount = active.stream()
                .filter(d -> d.getType() == DonationType.MONETARY && d.getAmount() != null)
                .map(Donation::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long pledged     = active.stream().filter(d -> d.getStatus() == DonationStatus.PLEDGED).count();
        long received    = active.stream().filter(d -> d.getStatus() == DonationStatus.RECEIVED).count();
        long allocated   = active.stream().filter(d -> d.getStatus() == DonationStatus.ALLOCATED).count();
        long distributed = active.stream().filter(d -> d.getStatus() == DonationStatus.DISTRIBUTED).count();

        long activeCrises = crisisRepository.findByStatus(CrisisStatus.ACTIVE).size();
        long openRequests = helpRequestRepository.findByStatus(RequestStatus.OPEN).size();
        long deployed     = deploymentRepository.findByStatus(DeploymentStatus.DEPLOYED).size();

        // Top crises by donation amount
        Map<Long, List<Donation>> byCrisis = active.stream()
                .filter(d -> d.getCrisis() != null)
                .collect(Collectors.groupingBy(d -> d.getCrisis().getId()));

        List<CrisisBreakdown> topCrises = byCrisis.entrySet().stream()
                .map(e -> {
                    Donation first = e.getValue().get(0);
                    String name = first.getCrisis().getName();
                    BigDecimal crisisAmount = e.getValue().stream()
                            .filter(d -> d.getType() == DonationType.MONETARY && d.getAmount() != null)
                            .map(Donation::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return new CrisisBreakdown(e.getKey(), name, e.getValue().size(), crisisAmount);
                })
                .sorted(Comparator.comparing(CrisisBreakdown::totalAmount).reversed())
                .limit(5)
                .toList();

        return new TransparencyStats(
                total, totalAmount, "USD",
                pledged, received, allocated, distributed,
                activeCrises, openRequests, deployed,
                topCrises);
    }
}
