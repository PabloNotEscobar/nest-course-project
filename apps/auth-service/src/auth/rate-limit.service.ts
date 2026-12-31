import {Injectable} from '@nestjs/common';
import {RedisService} from '../redis/redis.service';

@Injectable()
export class RateLimitService {
    constructor(private redis: RedisService) {
    }

    checkLogin(ip: string) {
        return this.redis.incrementWithExpiry(`rate-limit:login:${ip}`, 60);
    }
}
