import {Injectable, NotFoundException} from '@nestjs/common';
import {InjectRepository} from '@nestjs/typeorm';
import {Repository} from 'typeorm';
import {Task} from './task.entity';
import {NotificationsService} from '../notifications/notifications.service';
import {RedisPubSubService} from '../notifications/redis-pubsub.service';

@Injectable()
export class TasksService {
    constructor(@InjectRepository(Task) private repo: Repository<Task>, private notifications: NotificationsService, private pubsub: RedisPubSubService) {
    }

    findAll() {
        return this.repo.find({order: {createdAt: 'DESC'}})
    }

    async findOne(id: number) {
        const t = await this.repo.findOneBy({id});
        if (!t) throw new NotFoundException('Task not found');
        return t
    }

    async create(data: Partial<Task>) {
        const t = await this.repo.save(this.repo.create(data));
        await this.notifications.taskCreated(t.id);
        await this.pubsub.publish('task.created', {id: t.id, employeeId: t.employeeId, title: t.title});
        return t
    }

    async update(id: number, data: Partial<Task>) {
        const t = await this.findOne(id);
        Object.assign(t, data);
        return this.repo.save(t)
    }

    async remove(id: number) {
        await this.repo.delete(id);
        return {success: true}
    }
}
