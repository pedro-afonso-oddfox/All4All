package org.all4all;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.all4all.domain.User;
import org.all4all.repository.UserRepository;
import org.all4all.security.Hashes;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "allforall.anthropic.api-key=", "allforall.resend.api-key=", "allforall.email.dev-recipient="})
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class SecurityTests {

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;

    /** A fresh address per call keeps the per-IP limits of one test out of the others. */
    private static String freshIp() {
        return "198.51.100." + SEQUENCE.incrementAndGet();
    }

    private ResultActions send(MockHttpServletRequestBuilder req, String ip, String token, String body) throws Exception {
        req.header("CF-Connecting-IP", ip).contentType(MediaType.APPLICATION_JSON);
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.content(body);
        return mvc.perform(req);
    }

    private ResultActions register(String email, String role) throws Exception {
        return send(post("/api/auth/register"), freshIp(), null, """
                {"email":"%s","password":"secret-pass1","fullName":"Test","role":"%s","consentGiven":true}
                """.formatted(email, role));
    }

    private ResultActions login(String email, String password) throws Exception {
        return send(post("/api/auth/login"), freshIp(), null,
                "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password));
    }

    private String token(ResultActions result) throws Exception {
        JsonNode body = json.readTree(result.andReturn().getResponse().getContentAsString());
        return body.get("token").asText();
    }

    @Test
    void privilegedRolesCannotBeSelfAssigned() throws Exception {
        for (String role : new String[] {"ADMIN", "COORDINATOR"}) {
            register(role + "@test.org", role).andExpect(status().isBadRequest());
            assertThat(users.existsByEmail(role + "@test.org")).isFalse();
        }
        register("donor@test.org", "DONOR").andExpect(status().isCreated());
    }

    @Test
    void accountLocksAfterFiveFailedLogins() throws Exception {
        register("lock@test.org", "DONOR");
        for (int i = 0; i < 5; i++) login("lock@test.org", "wrong").andExpect(status().isBadRequest());
        login("lock@test.org", "secret-pass1").andExpect(status().isBadRequest());

        User user = users.findByEmail("lock@test.org").orElseThrow();
        user.setLockedUntil(Instant.now().minusSeconds(1));
        users.save(user);
        login("lock@test.org", "secret-pass1").andExpect(status().isOk());
    }

    @Test
    void passwordResetStoresOnlyAHashAndEndsExistingSessions() throws Exception {
        String session = token(register("reset@test.org", "DONOR"));
        send(get("/api/donations/mine"), freshIp(), session, null).andExpect(status().isOk());

        User user = users.findByEmail("reset@test.org").orElseThrow();
        user.setPasswordResetToken(Hashes.sha256("raw-token"));
        user.setPasswordResetExpiry(Instant.now().plus(1, ChronoUnit.HOURS));
        users.save(user);

        String body = "{\"token\":\"%s\",\"newPassword\":\"another-pass2\"}";
        send(post("/api/auth/reset-password"), freshIp(), null, body.formatted(Hashes.sha256("raw-token")))
                .andExpect(status().isBadRequest());
        send(post("/api/auth/reset-password"), freshIp(), null, body.formatted("raw-token"))
                .andExpect(status().isOk());

        send(get("/api/donations/mine"), freshIp(), session, null).andExpect(status().isUnauthorized());
        String renewed = token(login("reset@test.org", "another-pass2"));
        send(get("/api/donations/mine"), freshIp(), renewed, null).andExpect(status().isOk());
    }

    @Test
    void authEndpointsAreLimitedPerAddressEvenWithForgedForwardedHeader() throws Exception {
        String ip = freshIp();
        for (int i = 0; i < 11; i++) {
            var req = post("/api/auth/forgot-password").header("X-Forwarded-For", "10.0.0." + i);
            send(req, ip, null, "{\"email\":\"nobody@test.org\"}")
                    .andExpect(status().is(i < 10 ? 200 : 429));
        }
    }

    @Test
    void anonymousAndForgedTokensGet401AndOrdinaryUsersGet403() throws Exception {
        send(get("/api/donations/mine"), freshIp(), null, null).andExpect(status().isUnauthorized());
        send(get("/api/providers/me"), freshIp(), "not.a.token", null).andExpect(status().isUnauthorized());
        String donor = token(register("plain@test.org", "DONOR"));
        send(get("/api/donations"), freshIp(), donor, null).andExpect(status().isForbidden());
        send(get("/api/teams"), freshIp(), donor, null).andExpect(status().isForbidden());
        send(get("/api/deployments/1"), freshIp(), donor, null).andExpect(status().isForbidden());
    }

    @Test
    void crisesCannotBeInventedThroughTheNewsEndpoint() throws Exception {
        String donor = token(register("news@test.org", "DONOR"));
        send(post("/api/crises/from-news-event"), freshIp(), donor,
                "{\"headline\":\"</script><script>alert(1)</script>\",\"summary\":\"fake\"}")
                .andExpect(status().isConflict());
        send(post("/api/crises/from-news-event"), freshIp(), donor, "{\"headline\":\"Sudan Civil Conflict\"}")
                .andExpect(status().isCreated());
    }

    @Test
    void licenceNumberIsPrivateAndErasedWithTheAccount() throws Exception {
        String provider = token(register("pro@test.org", "PROVIDER"));
        var created = send(post("/api/providers"), freshIp(), provider,
                "{\"displayName\":\"Dr Test\",\"bio\":\"About me\",\"skills\":[\"surgery\"],\"licenseNumber\":\"LIC-1\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.licenseNumber").value("LIC-1"));
        long id = json.readTree(created.andReturn().getResponse().getContentAsString()).get("id").asLong();

        send(get("/api/providers/" + id), freshIp(), null, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Dr Test"))
                .andExpect(jsonPath("$.licenseNumber").isEmpty());

        send(delete("/api/users/me"), freshIp(), provider, null).andExpect(status().isNoContent());
        send(get("/api/providers/" + id), freshIp(), null, null)
                .andExpect(jsonPath("$.displayName").value("Deleted User"))
                .andExpect(jsonPath("$.bio").isEmpty())
                .andExpect(jsonPath("$.skills").isEmpty());
        send(get("/api/donations/mine"), freshIp(), provider, null).andExpect(status().isUnauthorized());
    }

    @Test
    void oversizedAiRequestsAreRejected() throws Exception {
        send(post("/api/ai/crisis-brief"), freshIp(), null,
                "{\"name\":\"x\",\"description\":\"" + "a".repeat(5000) + "\"}").andExpect(status().isBadRequest());
        send(post("/api/ai/crisis-brief"), freshIp(), null, "{\"name\":\"Flood\"}").andExpect(status().isOk());
    }

    @Test
    void crossOriginRequestsAreLimitedToKnownSites() throws Exception {
        mvc.perform(options("/api/crises").header("Origin", "http://localhost:3000")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3000"));
        mvc.perform(options("/api/crises").header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
