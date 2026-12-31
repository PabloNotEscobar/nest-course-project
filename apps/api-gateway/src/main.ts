import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './api-gateway.module';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);

  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  await app.listen(process.env.API_GATEWAY_PORT || 3010);
}

bootstrap();
