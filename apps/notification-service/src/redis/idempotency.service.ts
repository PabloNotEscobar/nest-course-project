import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class IdempotencyService implements OnModuleDestroy {
    private readonly redis: Redis;

    constructor(config: ConfigService) {
        this.redis = new Redis({
            host: config.get<string>('REDIS_HOST', 'localhost'),
            port: Number(config.get<string>('REDIS_PORT', '6379')),
        });
    }

    async isProcessed(eventId: string): Promise<boolean> {
        const result = await this.redis.exists(
            `processed-event:${eventId}`,
        );

        return result === 1;
    }

    async markAsProcessed(eventId: string): Promise<boolean> {
        const result = await this.redis.set(
            `processed-event:${eventId}`,
            '1',
            'EX',
            86400,
            'NX',
        );

        return result === 'OK';
    }

    async onModuleDestroy(): Promise<void> {
        await this.redis.quit();
    }
}