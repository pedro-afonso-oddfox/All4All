package org.oneforall.service;

import org.oneforall.domain.HelpRequest;
import org.oneforall.domain.Provider;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.ResourceCategory;
import org.oneforall.dto.MatchDtos.MatchResult;
import org.oneforall.dto.MatchDtos.ProviderMatch;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.ResourceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class MatchingService {

    private final HelpRequestService helpRequestService;
    private final ProviderRepository providerRepository;
    private final ResourceRepository resourceRepository;
    private final ResourceService resourceService;

    public MatchingService(HelpRequestService helpRequestService, ProviderRepository providerRepository,
                           ResourceRepository resourceRepository, ResourceService resourceService) {
        this.helpRequestService = helpRequestService;
        this.providerRepository = providerRepository;
        this.resourceRepository = resourceRepository;
        this.resourceService = resourceService;
    }

    public MatchResult matchForRequest(Long helpRequestId) {
        HelpRequest hr = helpRequestService.require(helpRequestId);

        List<Provider> candidates = providerRepository.findByAvailableTrue();
        List<ProviderMatch> ranked = candidates.stream()
                .map(p -> score(p, hr))
                .filter(m -> m.score() > 0)
                .sorted(Comparator.comparingInt(ProviderMatch::score).reversed())
                .toList();

        Set<ResourceCategory> suggestedCategories = resourceCategoriesFor(hr.getCategory());
        var suggestedResources = suggestedCategories.stream()
                .flatMap(cat -> resourceRepository.findByCategoryAndAvailableTrue(cat).stream())
                .map(resourceService::toResponse)
                .toList();

        return new MatchResult(helpRequestId, ranked, suggestedResources);
    }

    private ProviderMatch score(Provider p, HelpRequest hr) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (p.getCategories().contains(hr.getCategory())) {
            score += 40;
            reasons.add("Serves " + hr.getCategory() + " needs");
        }

        Set<String> overlap = new java.util.HashSet<>(p.getSkills());
        overlap.retainAll(hr.getRequiredSkills());
        int skillPoints = Math.min(overlap.size() * 10, 30);
        if (skillPoints > 0) {
            score += skillPoints;
            reasons.add("Matches " + overlap.size() + " required skill(s): " + overlap);
        }

        if (p.isAvailable()) {
            score += 20;
            reasons.add("Available");
        }

        if (p.getCapacity() >= 1) {
            score += 10;
            reasons.add("Capacity: " + p.getCapacity());
        }

        int ratingBonus = (int) (p.getRatingAvg() * 5);
        if (ratingBonus > 0) {
            score += ratingBonus;
            reasons.add(String.format("Rating %.1f/5.0", p.getRatingAvg()));
        }

        return new ProviderMatch(
                new org.oneforall.dto.ProviderDtos.ProviderResponse(
                        p.getId(),
                        p.getUser() != null ? p.getUser().getId() : null,
                        p.getDisplayName(), p.getCategories(), p.getSkills(),
                        p.getCapacity(), p.isAvailable(), p.getLocation(), p.getBio(),
                        p.getRatingAvg(), p.getRatingCount(),
                        p.getVerificationTier(), p.getLinkedinUrl(), p.getLicenseNumber()),
                score, reasons);
    }

    private Set<ResourceCategory> resourceCategoriesFor(NeedCategory need) {
        return switch (need) {
            case MEDICAL -> EnumSet.of(ResourceCategory.MEDICAL_EQUIPMENT, ResourceCategory.MEDICINE, ResourceCategory.PROTECTIVE_GEAR);
            case RESCUE -> EnumSet.of(ResourceCategory.VEHICLE, ResourceCategory.TOOLS, ResourceCategory.COMMUNICATION_GEAR);
            case CONSTRUCTION -> EnumSet.of(ResourceCategory.TOOLS, ResourceCategory.HEAVY_MACHINERY);
            case FIREFIGHTING -> EnumSet.of(ResourceCategory.WATER, ResourceCategory.PROTECTIVE_GEAR, ResourceCategory.VEHICLE);
            case LOGISTICS -> EnumSet.of(ResourceCategory.VEHICLE, ResourceCategory.COMMUNICATION_GEAR);
            case WATER_SANITATION -> EnumSet.of(ResourceCategory.WATER);
            case FOOD -> EnumSet.of(ResourceCategory.FOOD);
            case SHELTER -> EnumSet.of(ResourceCategory.SHELTER);
            case POWER_ENERGY -> EnumSet.of(ResourceCategory.POWER_GENERATOR);
            case COMMUNICATIONS -> EnumSet.of(ResourceCategory.COMMUNICATION_GEAR);
            default -> EnumSet.of(ResourceCategory.OTHER);
        };
    }
}
