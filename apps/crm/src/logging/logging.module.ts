import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';
import { LoggingService } from './logging.service';
import { ELASTICSEARCH_CLIENT } from './logging.constants';

@Module({
    providers: [
        {
            provide: ELASTICSEARCH_CLIENT,
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
                return new Client({
                    node: configService.get<string>(
                        'ELASTICSEARCH_NODE',
                        'http://localhost:9200',
                    ),
                    requestTimeout: 2000,
                    maxRetries: 1,
                });
            },
        },
        LoggingService,
    ],
    exports: [LoggingService],
})
export class LoggingModule {}