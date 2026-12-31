
import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Consumer, Kafka } from 'kafkajs';

import { KafkaService } from '@app/common';
import { NotificationsService } from '../notifications/notifications.service';
import { IdempotencyService } from '../redis/idempotency.service';

interface TaskCreatedEvent {
    id: string;
    eventType: string;
    payload: {
        id: number;
        title: string;
        employeeId: number;
    };
}

@Injectable()
export class KafkaConsumerService
    implements OnModuleInit, OnModuleDestroy
{
    private readonly logger = new Logger(KafkaConsumerService.name);
    private readonly consumer: Consumer;

    private readonly retryDelays: Record<string, number> = {
        'retry.1': 5000,
        'retry.2': 15000,
        'retry.3': 30000,
    };

    constructor(
        private readonly configService: ConfigService,
        private readonly notificationsService: NotificationsService,
        private readonly idempotencyService: IdempotencyService,
        private readonly kafkaService: KafkaService,
    ) {
        const brokers = this.configService
            .get<string>('KAFKA_BROKERS', 'localhost:9092')
            .split(',')
            .map((broker) => broker.trim());

        const kafka = new Kafka({
            clientId: this.configService.get<string>(
                'KAFKA_CLIENT_ID',
                'nestjs-course',
            ),
            brokers,
        });

        this.consumer = kafka.consumer({
            groupId: 'notification-service',
        });
    }

    async onModuleInit(): Promise<void> {
        await this.consumer.connect();

        const topics = [
            'task.created.v1',
            'retry.1',
            'retry.2',
            'retry.3',
        ];

        for (const topic of topics) {
            await this.consumer.subscribe({
                topic,
                fromBeginning: true,
            });
        }

        await this.consumer.run({
            eachMessage: async ({ topic, message, heartbeat }) => {
                const value = message.value?.toString();

                if (!value) return;

                const event = JSON.parse(value) as TaskCreatedEvent;

                const delay = this.retryDelays[topic];

                if (delay) {
                    this.logger.warn(
                        `Retrying event ${event.id} from ${topic} in ${delay}ms`,
                    );

                    const endTime = Date.now() + delay;

                    while (Date.now() < endTime) {
                        await new Promise((resolve) => setTimeout(resolve, 3000));
                        await heartbeat();
                    }
                }

                const alreadyProcessed =
                    await this.idempotencyService.isProcessed(event.id);

                if (alreadyProcessed) {
                    this.logger.log(`Event ${event.id} already processed`);
                    return;
                }

                try {
                    await this.notificationsService.taskCreated(
                        event.payload.id,
                        event.id,
                    );

                    const marked =
                        await this.idempotencyService.markAsProcessed(
                            event.id,
                        );

                    if (!marked) {
                        this.logger.log(
                            `Event ${event.id} was already marked as processed`,
                        );
                        return;
                    }

                    this.logger.log(
                        `Event ${event.id} processed successfully`,
                    );
                } catch (error) {
                    const retryTopics: Record<string, string> = {
                        'task.created.v1': 'retry.1',
                        'retry.1': 'retry.2',
                        'retry.2': 'retry.3',
                        'retry.3': 'task.created.v1.dlq',
                    };

                    const nextTopic = retryTopics[topic];

                    if (!nextTopic) {
                        throw error;
                    }

                    await this.kafkaService.publish(
                        nextTopic,
                        event,
                        event.id,
                    );

                    this.logger.warn(
                        `Event ${event.id} failed in ${topic}. Sent to ${nextTopic}`,
                    );
                }
            },
        });

        this.logger.log('Kafka consumer connected');
    }

    async onModuleDestroy(): Promise<void> {
        await this.consumer.disconnect();
        this.logger.log('Kafka consumer disconnected');
    }
}
