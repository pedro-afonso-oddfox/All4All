package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.HelpRequest;
import org.oneforall.domain.User;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.RequestStatus;
import org.oneforall.domain.enums.Urgency;
import org.oneforall.dto.HelpRequestDtos.CreateHelpRequest;
import org.oneforall.dto.HelpRequestDtos.HelpRequestResponse;
import org.oneforall.repository.HelpRequestRepository;
import org.oneforall.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class HelpRequestService {

    private final HelpRequestRepository helpRequestRepository;
    private final UserRepository userRepository;
    private final CrisisService crisisService;

    public HelpRequestService(HelpRequestRepository helpRequestRepository,
                               UserRepository userRepository,
                               CrisisService crisisService) {
        this.helpRequestRepository = helpRequestRepository;
        this.userRepository = userRepository;
        this.crisisService = crisisService;
    }

    public HelpRequestResponse create(CreateHelpRequest req) {
        HelpRequest hr = new HelpRequest();
        hr.setCrisis(crisisService.require(req.crisisId()));
        hr.setRequester(currentUser());
        hr.setTitle(req.title());
        hr.setCategory(req.category());
        hr.setUrgency(req.urgency() != null ? req.urgency() : Urgency.MEDIUM);
        hr.setDescription(req.description());
        hr.setQuantityNeeded(req.quantityNeeded() != null ? req.quantityNeeded() : 1);
        if (req.requiredSkills() != null) hr.setRequiredSkills(req.requiredSkills());
        hr.setLocation(req.location());
        hr.setLatitude(req.latitude());
        hr.setLongitude(req.longitude());
        return toResponse(helpRequestRepository.save(hr));
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> findAll() {
        return helpRequestRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> findOpen() {
        return helpRequestRepository.findByStatus(RequestStatus.OPEN).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> findByCategory(NeedCategory category) {
        return helpRequestRepository.findByCategory(category).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> findByCrisis(Long crisisId) {
        return helpRequestRepository.findByCrisisId(crisisId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public HelpRequestResponse get(Long id) {
        return toResponse(require(id));
    }

    public void delete(Long id) {
        helpRequestRepository.delete(require(id));
    }

    HelpRequest require(Long id) {
        return helpRequestRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("HelpRequest not found: " + id));
    }

    HelpRequestResponse toResponse(HelpRequest hr) {
        return new HelpRequestResponse(
                hr.getId(),
                hr.getCrisis() != null ? hr.getCrisis().getId() : null,
                hr.getCrisis() != null ? hr.getCrisis().getName() : null,
                hr.getRequester() != null ? hr.getRequester().getId() : null,
                hr.getTitle(), hr.getCategory(), hr.getUrgency(), hr.getStatus(),
                hr.getDescription(), hr.getQuantityNeeded(), hr.getQuantityFulfilled(),
                hr.getRequiredSkills(), hr.getLocation());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user not found"));
    }
}
