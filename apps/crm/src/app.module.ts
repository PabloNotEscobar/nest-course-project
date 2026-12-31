import {Module} from '@nestjs/common';
import {ConfigModule, ConfigService} from '@nestjs/config';
import {TypeOrmModule} from '@nestjs/typeorm';
import {BullModule} from '@nestjs/bullmq';
import {RedisModule} from './redis/redis.module';
import {AuthModule} from './auth/auth.module';
import {UsersModule} from './users/users.module';
import {EmployeesModule} from './employees/employees.module';
import {DepartmentsModule} from './departments/departments.module';
import {TasksModule} from './tasks/tasks.module';
import {NotificationsModule} from './notifications/notifications.module';
import {HealthModule} from './health/health.module';
import {StorageModule} from './storage/storage.module';
import {MailModule} from './mail/mail.module';
import {User} from './users/user.entity';
import {Employee} from './employees/employee.entity';
import {Department} from './departments/department.entity';
import {Task} from './tasks/task.entity';
import {MetricsModule} from './metrics/metrics.module';

@Module({
    imports: [
        ConfigModule.forRoot({isGlobal: true}),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (c: ConfigService) => {
                console.log('DATABASE CONFIG:', {
                    host: c.get('DB_HOST'),
                    port: c.get('DB_PORT'),
                    username: c.get('DB_USERNAME'),
                    password: c.get('DB_PASSWORD'),
                    database: c.get('DB_DATABASE'),
                });

                return {
                    type: 'postgres',
                    host: c.get('DB_HOST'),
                    port: Number(c.get('DB_PORT', 5432)),
                    username: c.get('DB_USERNAME'),
                    password: c.get('DB_PASSWORD'),
                    database: c.get('DB_DATABASE'),
                    entities: [User, Employee, Department, Task],
                    synchronize: c.get('NODE_ENV') !== 'production'
                };
            }
        }),
        BullModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (c: ConfigService) => ({
                connection: {
                    host: c.get('REDIS_HOST'),
                    port: Number(c.get('REDIS_PORT', 6379))
                }
            })
        }),
        RedisModule, MailModule, NotificationsModule, UsersModule, AuthModule, DepartmentsModule, EmployeesModule, TasksModule, StorageModule, HealthModule, MetricsModule,

    ]
})
export class AppModule {
}
