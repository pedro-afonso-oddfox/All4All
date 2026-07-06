package org.oneforall.domain.enums;

/** Lifecycle of a donation from pledge through distribution. */
public enum DonationStatus {
    PLEDGED,
    RECEIVED,
    ALLOCATED,
    DISTRIBUTED,
    CANCELLED
}
