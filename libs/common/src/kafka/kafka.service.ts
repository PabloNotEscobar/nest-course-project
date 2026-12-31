import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(KafkaService.name);

    private readonly producer: Producer;

    constructor(private readonly configService: ConfigService) {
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

        this.producer = kafka.producer({
            idempotent: true,
            maxInFlightRequests: 1,
        });
    }

    async onModuleInit(): Promise<void> {
        await this.producer.connect();

        this.logger.log('Kafka producer connected');
    }

    async onModuleDestroy(): Promise<void> {
        await this.producer.disconnect();

        this.logger.log('Kafka producer disconnected');
    }

    async publish(
        topic: string,
        event: unknown,
        key?: string,
    ): Promise<void> {
        await this.producer.send({
            topic,
            messages: [
                {
                    key,
                    value: JSON.stringify(event),
                },
            ],
        });

        this.logger.log(`Event published to topic "${topic}"`);
    }
}