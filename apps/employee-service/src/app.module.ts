import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Employee } from './employees/employee.entity';
import { Department } from './departments/department.entity';

import { EmployeesModule } from './employees/employees.module';
import { DepartmentsModule } from './departments/departments.module';

import { AuthModule } from './auth/auth.module';
import { RedisModule } from './redis/redis.module';
import { StorageModule } from './storage/storage.module';
import { LoggingModule } from './logging/logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env',
        }),
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                type: 'postgres',
                host: config.getOrThrow<string>('DB_HOST'),
                port: Number(config.getOrThrow<string>('DB_PORT')),
                username: config.getOrThrow<string>('DB_USERNAME'),
                password: config.getOrThrow<string>('DB_PASSWORD'),
                database: config.getOrThrow<string>('DB_DATABASE'),
                entities: [Employee, Department],
                synchronize: false,
            }),
        }),
        AuthModule,
        RedisModule,
        StorageModule,
        LoggingModule,
        EmployeesModule,
        DepartmentsModule,
    ],
})
export class AppModule {}
