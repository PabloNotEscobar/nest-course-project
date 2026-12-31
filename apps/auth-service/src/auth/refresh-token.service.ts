import {Injectable} from '@nestjs/common';
import {createHash} from 'crypto';
import {RedisService} from '../redis/redis.service';

@Injectable()
export class RefreshTokenService {
    private readonly ttl = Number(process.env.JWT_REFRESH_TTL_SECONDS || 604800);

    constructor(private redis: RedisService) {
    }

    extractUserId(raw: string) {
        const id = Number(raw?.split('.')[0]);
        return Number.isInteger(id) && id > 0 ? id : null;
    }

    private hash(raw: string) {
        return createHash('sha256').update(raw).digest('hex');
    }

    store(userId: number, raw: string) {
        return this.redis.set(`refresh-token:user:${userId}`, this.hash(raw), this.ttl);
    }

    async verify(userId: number, raw: string) {
        return (await this.redis.get(`refresh-token:user:${userId}`)) === this.hash(raw);
    }

    revoke(userId: number) {
        return this.redis.del(`refresh-token:user:${userId}`);
    }
}
