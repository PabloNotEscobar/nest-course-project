import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Client } from '@elastic/elasticsearch';
import { ELASTICSEARCH_CLIENT } from './logging.constants';
export type LogLevel = 'info' | 'warn' | 'error';

export interface StructuredLog {
    level: LogLevel;
    event: string;
    timestamp: string;
    [key: string]: unknown;
}

@Injectable()
export class LoggingService implements OnModuleDestroy {
    constructor(
        @Inject(ELASTICSEARCH_CLIENT)
        private readonly elasticsearch: Client,
    ) {}

    async log(
        level: LogLevel,
        event: string,
        metadata: Record<string, unknown> = {},
    ): Promise<void> {
        const document: StructuredLog = {
            ...metadata,
            level,
            event,
            timestamp: new Date().toISOString(),
        };

        try {
            const date = new Date().toISOString().slice(0, 10);

            await this.elasticsearch.index({
                index: `nestjs-logs-${date}`,
                document,
            });
        } catch (error) {
            // Ошибка логирования не должна ломать бизнес-операцию.
            process.stderr.write(
                `${JSON.stringify({
                    level: 'error',
                    event: 'logging.elasticsearch_failed',
                    message:
                        error instanceof Error ? error.message : 'Unknown error',
                    timestamp: new Date().toISOString(),
                })}\n`,
            );
        }
    }

    async onModuleDestroy(): Promise<void> {
        await this.elasticsearch.close();
    }

    async testConnection(): Promise<void> {
        await this.log('info', 'logging.test', {
            message: 'Elasticsearch connection test',
        });
    }
}