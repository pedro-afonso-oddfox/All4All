package org.oneforall.domain.enums;

public enum VerificationTier {
    /** Profile is self-reported — no external checks performed. */
    SELF_REPORTED,
    /** AllForAll has verified credentials (license, registration number, or LinkedIn). */
    PLATFORM_VERIFIED,
    /** A partner NGO or authority has confirmed this provider's credentials on the ground. */
    PARTNER_VERIFIED
}
