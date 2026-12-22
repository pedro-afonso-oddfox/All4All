package org.all4all.security;

import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTests {

    private static final String PUBLIC_SECRET =
            "dev-secret-change-me-please-use-a-long-random-value-in-production";

    private static JwtService service(String secret, String profile) {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles(profile);
        return new JwtService(secret, 60_000, env);
    }

    @Test
    void productionRejectsTokensSignedWithThePublicSecret() {
        String forged = service(PUBLIC_SECRET, "dev").generateToken("admin@x.org", "ADMIN", "hash");
        assertThatThrownBy(() -> service(PUBLIC_SECRET, "prod").parse(forged)).isInstanceOf(JwtException.class);
    }

    @Test
    void productionKeepsAProperSecretAcrossRestarts() {
        String secret = "a-real-secret-that-is-long-enough-0123456789";
        String token = service(secret, "prod").generateToken("a@x.org", "DONOR", "hash");
        JwtService restarted = service(secret, "prod");
        assertThat(restarted.matchesPassword(restarted.parse(token), "hash")).isTrue();
        assertThat(restarted.matchesPassword(restarted.parse(token), "changed")).isFalse();
    }
}
