
import {
    Injectable,
    NotFoundException,
    BadRequestException,
    BadGatewayException,
    GatewayTimeoutException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { DataSource, Repository } from 'typeorm';

import { Task } from './task.entity';
import { OutboxEvent } from '../outbox/outbox-event.entity';

@Injectable()
export class TasksService {
    private readonly employeeServiceUrl: string;

    constructor(
        @InjectRepository(Task)
        private readonly repo: Repository<Task>,
        private readonly httpService: HttpService,
        private readonly dataSource: DataSource,
        config: ConfigService,
    ) {
        this.employeeServiceUrl = config.get<string>(
            'EMPLOYEE_SERVICE_URL',
            'http://localhost:3002',
        );
    }

    findAll() {
        return this.repo.find({ order: { createdAt: 'DESC' } });
    }

    async findOne(id: number) {
        const task = await this.repo.findOneBy({ id });

        if (!task) {
            throw new NotFoundException('Task not found');
        }

        return task;
    }

    private async validateEmployee(
        employeeId: number,
        authorization: string,
    ) {
        try {
            await firstValueFrom(
                this.httpService.get(
                    `${this.employeeServiceUrl}/api/v1/employees/${employeeId}`,
                    {
                        headers: { Authorization: authorization },
                    },
                ),
            );
        } catch (error) {
            if (isAxiosError(error)) {
                if (error.response?.status === 404) {
                    throw new BadRequestException('Employee not found');
                }

                if (
                    error.response?.status === 401 ||
                    error.response?.status === 403
                ) {
                    throw new BadRequestException(
                        'Employee Service rejected authorization',
                    );
                }

                if (error.code === 'ECONNABORTED') {
                    throw new GatewayTimeoutException(
                        'Employee Service timeout',
                    );
                }
            }

            throw new BadGatewayException(
                'Employee Service is unavailable',
            );
        }
    }

    async create(data: Partial<Task>, authorization: string) {
        if (data.employeeId !== undefined && data.employeeId !== null) {
            await this.validateEmployee(data.employeeId, authorization);
        }

        return this.dataSource.transaction(async (manager) => {
            const taskRepository = manager.getRepository(Task);
            const outboxRepository = manager.getRepository(OutboxEvent);

            const task = taskRepository.create(data);
            const savedTask = await taskRepository.save(task);

            const event = outboxRepository.create({
                eventType: 'task.created.v1',
                payload: savedTask,
            });

            await outboxRepository.save(event);

            return savedTask;
        });
    }

    async update(id: number, data: Partial<Task>) {
        const task = await this.findOne(id);
        Object.assign(task, data);
        return this.repo.save(task);
    }

    async remove(id: number) {
        const task = await this.findOne(id);
        await this.repo.remove(task);
        return { success: true };
    }
}
