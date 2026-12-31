import {Module} from '@nestjs/common';
import {BullModule} from '@nestjs/bullmq';
import {NotificationsService} from './notifications.service';
import {NotificationsProcessor} from './notifications.processor';
import {RedisPubSubService} from './redis-pubsub.service';

@Module({
    imports: [BullModule.registerQueue({name: 'notifications'})],
    providers: [NotificationsService, NotificationsProcessor, RedisPubSubService],
    exports: [NotificationsService, RedisPubSubService]
})
export class NotificationsModule {
}
