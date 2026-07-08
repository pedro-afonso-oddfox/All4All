package org.oneforall.service;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * Minimal in-process TTL cache for AI/network results that don't change between requests —
 * avoids re-querying Claude (or ReliefWeb) every time the same entity is viewed.
 */
final class TtlCache<K, V> {

    private record Entry<T>(T value, Instant expiresAt) {}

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
        map.put(key, new Entry<>(value, Instant.now().plusMillis(ttlMillis)));
        return value;
    }
}
