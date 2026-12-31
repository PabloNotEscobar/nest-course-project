
import {
    Injectable,
    Logger,
    OnModuleInit,
    OnModuleDestroy,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { OutboxEvent } from './outbox-event.entity';
import { KafkaService } from '@app/common';

@Injectable()
export class OutboxPublisherService
    implements OnModuleInit, OnModuleDestroy
{
    private readonly logger = new Logger(OutboxPublisherService.name);
    private timer: NodeJS.Timeout;
    private isRunning = false;

    constructor(
        @InjectRepository(OutboxEvent)
        private readonly outboxRepository: Repository<OutboxEvent>,
        private readonly kafkaService: KafkaService,
    ) {}

    onModuleInit() {
        this.timer = setInterval(() => {
            void this.publishPendingEvents();
        }, 1000);
    }

    onModuleDestroy() {
        clearInterval(this.timer);
    }

    async publishPendingEvents() {
        if (this.isRunning) {
            return;
        }

        this.isRunning = true;

        try {
            const events = await this.claimEvents();

            for (const event of events) {
                await this.publishEvent(event);
            }
        } catch (error) {
            this.logger.error('Failed to process outbox events', error);
        } finally {
            this.isRunning = false;
        }
    }

    private async claimEvents(): Promise<OutboxEvent[]> {
        return this.outboxRepository.manager.transaction(
            async (manager) => {
                const now = new Date();

                const events = await manager
                    .getRepository(OutboxEvent)
                    .createQueryBuilder('event')
                    .setLock('pessimistic_write')
                    .setOnLocked('skip_locked')
                    .where('event.published = false')
                    .andWhere(
                        '(event.processing = false OR event."processingUntil" < :now)',
                        { now },
                    )
                    .andWhere(
                        '(event."nextAttemptAt" IS NULL OR event."nextAttemptAt" <= :now)',
                        { now },
                    )
                    .orderBy('event."createdAt"', 'ASC')
                    .take(10)
                    .getMany();

                for (const event of events) {
                    event.processing = true;
                    event.processingUntil = new Date(
                        now.getTime() + 30000,
                    );
                }

                await manager.save(events);

                return events;
            },
        );
    }

    private async publishEvent(event: OutboxEvent) {
        try {
            await this.kafkaService.publish(
                event.eventType,
                {
                    id: event.id,
                    eventType: event.eventType,
                    payload: event.payload,
                    createdAt: event.createdAt,
                },
                event.id,
            );

            await this.outboxRepository.update(event.id, {
                published: true,
                processing: false,
                processingUntil: null,
            });

            this.logger.log(`Published event ${event.id}`);
        } catch (error) {
            await this.outboxRepository.update(event.id, {
                processing: false,
                processingUntil: null,
                nextAttemptAt: new Date(Date.now() + 5000),
            });

            this.logger.error(
                `Failed to publish event ${event.id}`,
                error,
            );
        }
    }
}
