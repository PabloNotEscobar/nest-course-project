import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';
import {Employee} from './employee.entity';
import {EmployeesService} from './employees.service';
import {EmployeesController} from './employees.controller';
import {StorageModule} from '../storage/storage.module';
import {NotificationsModule} from '../notifications/notifications.module';

@Module({
    imports: [TypeOrmModule.forFeature([Employee]), StorageModule, NotificationsModule],
    providers: [EmployeesService],
    controllers: [EmployeesController]
})
export class EmployeesModule {
}
