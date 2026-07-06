package org.oneforall.domain.enums;

/** Who a user is in the marketplace. */
public enum Role {
    ADMIN,        // platform administrator
    COORDINATOR,  // relief-org staff who organize teams & logistics
    PROVIDER,     // a professional / team / org offering help (the "freelancer")
    REQUESTER,    // a person/org on the ground raising needs (the "client")
    DONOR         // gives money or goods
}
