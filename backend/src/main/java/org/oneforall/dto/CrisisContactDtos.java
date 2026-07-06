package org.oneforall.dto;

import java.util.List;

public final class CrisisContactDtos {
    private CrisisContactDtos() {}

    public record ContactOrganization(
            String name,
            String type,        // UN_AGENCY | NATIONAL_SOCIETY | INTERNATIONAL_NGO | GOVERNMENT_CLUSTER
            String role,
            String website,
            String email,
            String phone,
            String relevance) {}

    public record CrisisContacts(
            List<ContactOrganization> organizations,
            String coordinationNote,
            boolean aiPowered) {}
}
