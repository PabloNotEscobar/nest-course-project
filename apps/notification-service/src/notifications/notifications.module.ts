import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsService } from './notifications.service';
import { NotificationsProcessor } from './notifications.processor';
import { KafkaConsumerService } from '../kafka/kafka-consumer.service';
import {IdempotencyService} from "../redis/idempotency.service";
import { KafkaModule } from '@app/common';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'notifications',
    }),
    KafkaModule,
  ],
  providers: [
    NotificationsService,
    NotificationsProcessor,
    KafkaConsumerService,
    IdempotencyService
  ],
})
export class NotificationsModule {}
