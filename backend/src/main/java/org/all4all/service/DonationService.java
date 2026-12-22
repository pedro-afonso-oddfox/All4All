package org.all4all.service;

import jakarta.persistence.EntityNotFoundException;
import org.all4all.domain.Donation;
import org.all4all.domain.User;
import org.all4all.domain.enums.DonationStatus;
import org.all4all.dto.DonationDtos.DonationRequest;
import org.all4all.dto.DonationDtos.DonationResponse;
import org.all4all.dto.DonationDtos.DonationStatusUpdate;
import org.all4all.repository.CrisisRepository;
import org.all4all.repository.DonationRepository;
import org.all4all.repository.HelpRequestRepository;
import org.all4all.repository.TeamRepository;
import org.all4all.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DonationService {

    private final DonationRepository donationRepository;
    private final UserRepository userRepository;
    private final CrisisRepository crisisRepository;
    private final HelpRequestRepository helpRequestRepository;
    private final TeamRepository teamRepository;
    private final EmailService emailService;
    private final AuditService auditService;

    public DonationService(DonationRepository donationRepository, UserRepository userRepository,
                           CrisisRepository crisisRepository, HelpRequestRepository helpRequestRepository,
                           TeamRepository teamRepository, EmailService emailService,
                           AuditService auditService) {
        this.donationRepository = donationRepository;
        this.userRepository = userRepository;
        this.crisisRepository = crisisRepository;
        this.helpRequestRepository = helpRequestRepository;
        this.teamRepository = teamRepository;
        this.emailService = emailService;
        this.auditService = auditService;
    }

    public DonationResponse create(DonationRequest req) {
        User donor = currentUser();
        emailService.requireVerifiedSender(donor);
        Donation d = new Donation();
        d.setDonor(donor);
        d.setType(req.type());
        d.setAmount(req.amount());
        d.setCurrency(req.currency());
        d.setItemName(req.itemName());
        d.setItemCategory(req.itemCategory());
        d.setQuantity(req.quantity());
        d.setUnit(req.unit());
        d.setNote(req.note());
        if (req.crisisId() != null) {
            d.setCrisis(crisisRepository.findById(req.crisisId())
                    .orElseThrow(() -> new EntityNotFoundException("Crisis not found: " + req.crisisId())));
        }
        if (req.helpRequestId() != null) {
            d.setHelpRequest(helpRequestRepository.findById(req.helpRequestId())
                    .orElseThrow(() -> new EntityNotFoundException("HelpRequest not found: " + req.helpRequestId())));
        }
        Donation saved = donationRepository.save(d);
        emailService.notifyOrgsOfDonation(saved, saved.getCrisis(), donor);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> findAll() {
        return donationRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> findByCrisis(Long crisisId) {
        return donationRepository.findByCrisisId(crisisId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> findByStatus(DonationStatus status) {
        return donationRepository.findByStatus(status).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> findByCurrentDonor() {
        return donationRepository.findByDonorId(currentUser().getId()).stream().map(this::toResponse).toList();
    }

    public DonationResponse updateStatus(Long id, DonationStatusUpdate req) {
        Donation d = donationRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Donation not found: " + id));
        String prev = d.getStatus().name();
        d.setStatus(req.status());
        if (req.distributedByTeamId() != null) {
            d.setDistributedBy(teamRepository.findById(req.distributedByTeamId())
                    .orElseThrow(() -> new EntityNotFoundException("Team not found: " + req.distributedByTeamId())));
        }
        DonationResponse result = toResponse(donationRepository.save(d));
        String actor = SecurityContextHolder.getContext().getAuthentication().getName();
        auditService.logStatusChange("DONATION", id, prev, req.status().name(), actor, null);
        return result;
    }

    DonationResponse toResponse(Donation d) {
        return new DonationResponse(
                d.getId(),
                d.getDonor().getId(),
                d.getType(), d.getStatus(),
                d.getAmount(), d.getCurrency(),
                d.getItemName(), d.getItemCategory(),
                d.getQuantity(), d.getUnit(),
                d.getCrisis() != null ? d.getCrisis().getId() : null,
                d.getHelpRequest() != null ? d.getHelpRequest().getId() : null,
                d.getDistributedBy() != null ? d.getDistributedBy().getId() : null,
                d.getNote(),
                d.getImpactReportedAt(),
                d.getImpactSummary());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
    }
}
