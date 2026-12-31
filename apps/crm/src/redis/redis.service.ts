import {Injectable, Logger, OnModuleDestroy} from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
    private readonly logger = new Logger(RedisService.name);
    readonly client = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT || 6379),
        maxRetriesPerRequest: 2,
        connectTimeout: 5000,
        lazyConnect: false
    });

    async get(key: string) {
        return this.client.get(key);
    }

    async set(key: string, value: string, ttl?: number) {
        if (ttl) await this.client.set(key, value, 'EX', ttl); else await this.client.set(key, value);
    }

    async del(key: string) {
        return this.client.del(key);
    }

    async delByPattern(pattern: string) {
        let cursor = '0';
        do {
            const [next, keys] = await this.client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
            cursor = next;
            if (keys.length) await this.client.del(...keys);
        } while (cursor !== '0');
    }

    async incrementWithExpiry(key: string, ttl: number) {
        const result = await this.client.eval("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]); end; return n", 1, key, ttl);
        return Number(result);
    }

    async consumeIfMatches(key: string, expected: string) {
        return Number(await this.client.eval("local v=redis.call('GET',KEYS[1]); if v and v==ARGV[1] then redis.call('DEL',KEYS[1]); return 1 end; return 0", 1, key, expected)) === 1;
    }

    async ping() {
        return this.client.ping();
    }

    async safeGet(key: string) {
        try {
            return await this.get(key);
        } catch (e) {
            this.logger.warn(`Redis GET failed for ${key}: ${(e as Error).message}`);
            return null;
        }
    }

    async safeSet(key: string, value: string, ttl?: number) {
        try {
            await this.set(key, value, ttl);
        } catch (e) {
            this.logger.warn(`Redis SET failed for ${key}: ${(e as Error).message}`);
        }
    }

    async safeDel(key: string) {
        try {
            await this.del(key);
        } catch (e) {
            this.logger.warn(`Redis DEL failed for ${key}: ${(e as Error).message}`);
        }
    }

    async onModuleDestroy() {
        await this.client.quit();
    }
}
