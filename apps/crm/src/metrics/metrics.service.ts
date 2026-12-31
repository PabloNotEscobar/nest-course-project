
import { Injectable } from '@nestjs/common';
import {
    Registry,
    collectDefaultMetrics,
    Counter,
    Histogram,
    Gauge,
} from 'prom-client';

@Injectable()
export class MetricsService {
    private readonly registry = new Registry();

    // Общее количество HTTP-запросов
    private readonly httpRequestsTotal: Counter<string>;

    // Время обработки HTTP-запросов
    private readonly httpRequestDuration: Histogram<string>;

    // Количество запросов, которые сейчас обрабатываются
    private readonly httpActiveRequests: Gauge<string>;

    constructor() {
        collectDefaultMetrics({
            register: this.registry,
        });

        this.httpRequestsTotal = new Counter({
            name: 'http_requests_total',
            help: 'Total number of HTTP requests',
            labelNames: ['method', 'route', 'status_code'],
            registers: [this.registry],
        });

        this.httpRequestDuration = new Histogram({
            name: 'http_request_duration_seconds',
            help: 'HTTP request duration in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
            registers: [this.registry],
        });

        this.httpActiveRequests = new Gauge({
            name: 'http_active_requests',
            help: 'Number of currently active HTTP requests',
            registers: [this.registry],
        });
    }

    incrementActiveRequests(): void {
        this.httpActiveRequests.inc();
    }

    decrementActiveRequests(): void {
        this.httpActiveRequests.dec();
    }

    recordHttpRequest(
        method: string,
        route: string,
        statusCode: number,
        duration: number,
    ): void {
        const labels = {
            method,
            route,
            status_code: String(statusCode),
        };

        this.httpRequestsTotal.inc(labels);
        this.httpRequestDuration.observe(labels, duration);
    }

    async getMetrics(): Promise<string> {
        return this.registry.metrics();
    }

    getContentType(): string {
        return this.registry.contentType;
    }
}
