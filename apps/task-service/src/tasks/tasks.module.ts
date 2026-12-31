import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';

import { Task } from './task.entity';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import {OutboxEvent} from "../outbox/outbox-event.entity";

@Module({
    imports: [
        TypeOrmModule.forFeature([Task, OutboxEvent]),
        HttpModule.register({
            timeout: 2000,
            maxRedirects: 0,
        }),
    ],
    providers: [TasksService],
    controllers: [TasksController],
})
export class TasksModule {}
