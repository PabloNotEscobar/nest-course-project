
import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
    HttpException,
} from '@nestjs/common';
import { Observable, tap, catchError, finalize, throwError } from 'rxjs';
import { Request, Response } from 'express';
import { MetricsService } from './metrics.service';

@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
    constructor(
        private readonly metricsService: MetricsService,
    ) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<unknown> {
        const request = context.switchToHttp().getRequest<Request>();
        const response = context.switchToHttp().getResponse<Response>();

        // Не учитываем сам endpoint метрик
        if (request.path.endsWith('/metrics')) {
            return next.handle();
        }

        const method = request.method;
        const route = request.route?.path
            ? `${request.baseUrl}${request.route.path}`
            : 'unmatched';

        const start = process.hrtime.bigint();

        let statusCode = 200;

        this.metricsService.incrementActiveRequests();

        return next.handle().pipe(
            tap(() => {
                statusCode = response.statusCode;
            }),

            catchError((error: unknown) => {
                statusCode =
                    error instanceof HttpException
                        ? error.getStatus()
                        : 500;

                return throwError(() => error);
            }),

            finalize(() => {
                const duration =
                    Number(process.hrtime.bigint() - start) / 1_000_000_000;

                this.metricsService.recordHttpRequest(
                    method,
                    route,
                    statusCode,
                    duration,
                );

                this.metricsService.decrementActiveRequests();
            }),
        );
    }
}
