package org.all4all.security;

import jakarta.servlet.http.HttpServletRequest;

/** Works out the caller's address behind the hosting proxy (Render, fronted by Cloudflare). */
public final class ClientIp {

    private ClientIp() {}

    /**
     * Cloudflare overwrites CF-Connecting-IP, so callers cannot forge it. X-Forwarded-For is only
     * appended to by the proxy, so its first entry is caller-controlled: use it as a last resort.
     */
    public static String resolve(HttpServletRequest request) {
        String cloudflare = request.getHeader("CF-Connecting-IP");
        if (cloudflare != null && !cloudflare.isBlank()) return trim(cloudflare);
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) return trim(forwarded.split(",", 2)[0]);
        return request.getRemoteAddr();
    }

    private static String trim(String ip) {
        String value = ip.trim();
        return value.length() > 45 ? value.substring(0, 45) : value; // longest IPv6 text form
    }
}
