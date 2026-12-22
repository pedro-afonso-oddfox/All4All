package org.all4all.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Date;

/** Issues and validates HMAC-signed JWTs carrying the user's email (subject) and role. */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final String DEV_SECRET_PREFIX = "dev-secret-change-me";
    private static final String PASSWORD_VERSION = "pv";

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(@Value("${allforall.jwt.secret}") String secret,
                      @Value("${allforall.jwt.expiration-ms}") long expirationMs,
                      Environment environment) {
        this.key = resolveKey(secret, environment.acceptsProfiles(Profiles.of("prod")));
        this.expirationMs = expirationMs;
    }

    /** The default secret is public in the repository, so production must never sign with it. */
    private static SecretKey resolveKey(String secret, boolean production) {
        if (production && (secret.startsWith(DEV_SECRET_PREFIX) || secret.length() < 32)) {
            log.error("ALLFORALL_JWT_SECRET is missing or shorter than 32 characters. Using a random key: "
                    + "every restart will sign all users out until it is set.");
            return Jwts.SIG.HS256.key().build();
        }
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(String email, String role, String passwordHash) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .claim(PASSWORD_VERSION, passwordVersion(passwordHash))
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(expirationMs)))
                .signWith(key)
                .compact();
    }

    /** Returns the verified claims, or throws if the token is forged, malformed or expired. */
    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /** False once the password changes, so a reset signs out every existing session. */
    public boolean matchesPassword(Claims claims, String passwordHash) {
        String version = claims.get(PASSWORD_VERSION, String.class);
        return version != null && MessageDigest.isEqual(
                version.getBytes(StandardCharsets.UTF_8),
                passwordVersion(passwordHash).getBytes(StandardCharsets.UTF_8));
    }

    private static String passwordVersion(String passwordHash) {
        return Hashes.sha256("jwt:" + passwordHash).substring(0, 16);
    }
}
