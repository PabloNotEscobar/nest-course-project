
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { RedisModule } from './redis/redis.module';
import { MailModule } from './mail/mail.module';

@Module({
    imports: [
        // Загружаем корневой .env и делаем ConfigService глобальным.
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env',
        }),

        // Auth Service работает только с таблицей пользователей.
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                type: 'postgres',
                host: config.getOrThrow<string>('DB_HOST'),
                port: Number(config.getOrThrow<string>('DB_PORT')),
                username: config.getOrThrow<string>('DB_USERNAME'),
                password: config.getOrThrow<string>('DB_PASSWORD'),
                database: config.getOrThrow<string>('DB_DATABASE'),

                entities: [User],

                // Не изменяем существующую схему общей БД автоматически.
                synchronize: false,
            }),
        }),

        RedisModule,
        MailModule,
        UsersModule,
        AuthModule,
    ],
})
export class AppModule {}
