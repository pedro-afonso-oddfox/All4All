package org.all4all.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Hourly ceiling on AI calls that anonymous visitors can trigger, so abuse cannot run up the bill. */
@Component
class AiBudget {

    private static final long HOUR_MS = 3_600_000L;

    private final int maxPerHour;
    private long windowStart = System.currentTimeMillis();
    private int used = 0;

    AiBudget(@Value("${allforall.anthropic.max-public-calls-per-hour:300}") int maxPerHour) {
        this.maxPerHour = maxPerHour;
    }

    synchronized void spend() {
        long now = System.currentTimeMillis();
        if (now - windowStart >= HOUR_MS) {
            windowStart = now;
            used = 0;
        }
        if (used >= maxPerHour) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "AI briefs are busy right now — please try again later.");
        }
        used++;
    }
}
