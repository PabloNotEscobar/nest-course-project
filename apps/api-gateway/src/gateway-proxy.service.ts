import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { AxiosError } from 'axios';
import { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class GatewayProxyService {
  constructor(private readonly httpService: HttpService) {}

  async forward(
    request: Request,
    response: Response,
    serviceUrl: string,
  ): Promise<void> {
    const headers: Record<string, string> = {};

    for (const [name, value] of Object.entries(request.headers)) {
      if (
        value === undefined ||
        ['host', 'connection', 'content-length', 'accept-encoding'].includes(name)
      ) {
        continue;
      }

      headers[name] = Array.isArray(value) ? value.join(', ') : value;
    }

    try {
      const result = await firstValueFrom(
        this.httpService.request({
          method: request.method,
          url: `${serviceUrl.replace(/\/$/, '')}${request.originalUrl}`,
          headers,
          data: ['GET', 'HEAD'].includes(request.method)
            ? undefined
            : request.body,
          timeout: 2000,
          maxRedirects: 0,
          validateStatus: () => true,
        }),
      );

      const excludedHeaders = [
        'connection',
        'transfer-encoding',
        'content-length',
        'content-encoding',
      ];

      for (const [name, value] of Object.entries(result.headers)) {
        if (
          value === undefined ||
          excludedHeaders.includes(name.toLowerCase())
        ) {
          continue;
        }

        response.setHeader(
          name,
          Array.isArray(value) ? value.map(String) : String(value),
        );
      }

      response.status(result.status).send(result.data);
    } catch (error) {
      if (error instanceof AxiosError && !error.response) {
        throw new BadGatewayException(
          'Downstream service is unavailable',
        );
      }

      if (error instanceof AxiosError && error.response) {
        response
          .status(error.response.status)
          .send(error.response.data);
        return;
      }

      throw new InternalServerErrorException(
        'Gateway internal error',
      );
    }
  }
}
