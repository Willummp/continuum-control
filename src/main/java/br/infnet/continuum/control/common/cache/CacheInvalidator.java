package br.infnet.continuum.control.common.cache;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

@Component
public class CacheInvalidator {

    private final StringRedisTemplate redis;

    public CacheInvalidator(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public void invalidate() {
        try {
            redis.delete("stability:index");
            redis.delete("ops:overview");
        } catch (Exception ignored) {}
    }
}
