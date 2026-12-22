package org.all4all.service;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * Minimal in-process TTL cache for AI/network results that don't change between requests —
 * avoids re-querying Claude (or ReliefWeb) every time the same entity is viewed.
 */
final class TtlCache<K, V> {

    private record Entry<T>(T value, Instant expiresAt) {}

    /** Keys can come from public requests, so the cache must not grow without bound. */
    private static final int MAX_ENTRIES = 2000;

    private final ConcurrentHashMap<K, Entry<V>> map = new ConcurrentHashMap<>();
    private final long ttlMillis;

    TtlCache(long ttlMillis) {
        this.ttlMillis = ttlMillis;
    }

    V get(K key, Supplier<V> loader) {
        Entry<V> existing = map.get(key);
        if (existing != null && Instant.now().isBefore(existing.expiresAt())) {
            return existing.value();
        }
        V value = loader.get();
        if (map.size() >= MAX_ENTRIES) {
            Instant now = Instant.now();
            map.values().removeIf(e -> !now.isBefore(e.expiresAt()));
            if (map.size() >= MAX_ENTRIES) map.clear();
        }
        map.put(key, new Entry<>(value, Instant.now().plusMillis(ttlMillis)));
        return value;
    }
}
