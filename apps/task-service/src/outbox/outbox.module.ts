
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OutboxEvent } from './outbox-event.entity';
import { OutboxPublisherService } from './outbox-publisher.service';
import { KafkaModule } from '@app/common';

@Module({
    imports: [
        TypeOrmModule.forFeature([OutboxEvent]),
        KafkaModule,
    ],
    providers: [OutboxPublisherService],
})
export class OutboxModule {}
