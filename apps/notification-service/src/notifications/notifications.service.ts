import {Injectable, Logger} from '@nestjs/common';
import {InjectQueue} from '@nestjs/bullmq';
import {Queue} from 'bullmq';

@Injectable()
export class NotificationsService {
    private logger = new Logger(NotificationsService.name);

    constructor(@InjectQueue('notifications') private queue: Queue) {
    }

    async employeeCreated(employeeId: number) {
        await this.queue.add('employee.created', {employeeId}, {
            attempts: 3,
            backoff: {type: 'exponential', delay: 1000},
            removeOnComplete: 100,
            removeOnFail: 500
        });
        this.logger.log(`Queued employee.created #${employeeId}`)
    }

    async employeeUpdated(employeeId: number) {
        await this.queue.add('employee.updated', {employeeId}, {
            attempts: 3,
            backoff: {type: 'exponential', delay: 1000}
        })
    }

    async taskCreated(taskId: number, eventId: string) {
        await this.queue.add(
            'task.created',
            { taskId, eventId },
            {
                jobId: `notification-event-${eventId}`,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 1000,
                },
                removeOnComplete: 100,
                removeOnFail: 500,
            },
        );

        this.logger.log(
            `Queued task.created #${taskId}, event #${eventId}`,
        );
    }
}
