package org.oneforall.service;

import jakarta.persistence.EntityNotFoundException;
import org.oneforall.domain.Resource;
import org.oneforall.domain.enums.ResourceCategory;
import org.oneforall.dto.ResourceDtos.ResourceRequest;
import org.oneforall.dto.ResourceDtos.ResourceResponse;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.ResourceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ResourceService {

    private final ResourceRepository resourceRepository;
    private final ProviderRepository providerRepository;

    public ResourceService(ResourceRepository resourceRepository, ProviderRepository providerRepository) {
        this.resourceRepository = resourceRepository;
        this.providerRepository = providerRepository;
    }

    public ResourceResponse create(ResourceRequest req) {
        Resource r = new Resource();
        apply(r, req);
        return toResponse(resourceRepository.save(r));
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> findAll() {
        return resourceRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> findAvailable() {
        return resourceRepository.findByAvailableTrue().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> findByCategory(ResourceCategory category) {
        return resourceRepository.findByCategory(category).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ResourceResponse get(Long id) {
        return toResponse(require(id));
    }

    public ResourceResponse update(Long id, ResourceRequest req) {
        Resource r = require(id);
        apply(r, req);
        return toResponse(resourceRepository.save(r));
    }

    public void delete(Long id) {
        resourceRepository.delete(require(id));
    }

    Resource require(Long id) {
        return resourceRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Resource not found: " + id));
    }

    ResourceResponse toResponse(Resource r) {
        return new ResourceResponse(
                r.getId(), r.getName(), r.getCategory(),
                r.getQuantity(), r.getQuantityAvailable(), r.getUnit(),
                r.getOwner() != null ? r.getOwner().getId() : null,
                r.isAvailable(), r.getLocation(), r.getDescription());
    }

    private void apply(Resource r, ResourceRequest req) {
        r.setName(req.name());
        r.setCategory(req.category());
        if (req.quantity() != null) r.setQuantity(req.quantity());
        if (req.quantityAvailable() != null) r.setQuantityAvailable(req.quantityAvailable());
        r.setUnit(req.unit());
        if (req.ownerProviderId() != null) {
            r.setOwner(providerRepository.findById(req.ownerProviderId())
                    .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + req.ownerProviderId())));
        }
        if (req.available() != null) r.setAvailable(req.available());
        r.setLocation(req.location());
        r.setDescription(req.description());
    }
}
