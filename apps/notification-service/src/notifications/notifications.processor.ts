import {Logger} from '@nestjs/common';
import {OnWorkerEvent, Processor, WorkerHost} from '@nestjs/bullmq';
import {Job} from 'bullmq';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
    private logger = new Logger(NotificationsProcessor.name);

    async process(job: Job) {
        switch (job.name) {
            case 'employee.created':
                this.logger.log(`Process employee.created #${job.data.employeeId}`);
                break;
            case 'employee.updated':
                this.logger.log(`Process employee.updated #${job.data.employeeId}`);
                break;
            case 'task.created':
                this.logger.log(`Process task.created #${job.data.taskId}`);
                break;
            default:
                this.logger.warn(`Unknown job ${job.name}`)
        }
    }

    @OnWorkerEvent('failed') onFailed(job: Job, error: Error) {
        this.logger.error(`Job ${job?.name} failed: ${error.message}`)
    }
}
