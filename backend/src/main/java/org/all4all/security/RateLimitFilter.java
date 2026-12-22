package org.all4all.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.UrlPathHelper;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory, per-IP rate limiter. Each group of endpoints has its own allowance, strictest where a
 * request can guess a password, send an email or spend AI credit. Reads are not limited.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    enum Limit {
        AUTH(10, 60_000L),
        EMAIL(10, 600_000L),
        AI(20, 60_000L),
        WRITE(60, 60_000L);

        final int maxRequests;
        final long windowMs;

        Limit(int maxRequests, long windowMs) {
            this.maxRequests = maxRequests;
            this.windowMs = windowMs;
        }
    }

    private record Window(long expiresAt, int count) {}

    /** Expired windows are purged past this size, so the map cannot grow without bound. */
    private static final int PURGE_THRESHOLD = 10_000;

    /** Decodes the path, so an encoded URL cannot dodge its limit. */
    private static final UrlPathHelper PATHS = new UrlPathHelper();

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    static Limit limitFor(String method, String path) {
        if (method.equals("OPTIONS")) return null;
        if (path.startsWith("/api/auth/")) return Limit.AUTH;
        if (method.equals("GET") || method.equals("HEAD")) return null;
        if (path.startsWith("/api/ai/")) return Limit.AI;
        if (method.equals("POST") && (path.contains("/volunteer")
                || path.startsWith("/api/donations")
                || path.startsWith("/api/applications"))) return Limit.EMAIL;
        return Limit.WRITE;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        Limit limit = limitFor(request.getMethod(), PATHS.getPathWithinApplication(request));
        if (limit != null) {
            long now = System.currentTimeMillis();
            if (windows.size() > PURGE_THRESHOLD) {
                windows.values().removeIf(w -> w.expiresAt() <= now);
            }
            Window window = windows.compute(limit + "|" + ClientIp.resolve(request), (k, w) ->
                    w == null || w.expiresAt() <= now
                            ? new Window(now + limit.windowMs, 1)
                            : new Window(w.expiresAt(), w.count() + 1));
            if (window.count() > limit.maxRequests) {
                response.setStatus(429);
                response.setHeader("Retry-After", String.valueOf(Math.max(1, (window.expiresAt() - now) / 1000)));
                response.setContentType("application/json");
                response.getWriter().write("{\"detail\":\"Too many requests — please wait a minute and try again.\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
