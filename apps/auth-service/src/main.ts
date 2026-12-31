
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('AuthService');

  const app = await NestFactory.create(AppModule);

  // Позволяет читать refreshToken из HttpOnly cookie.
  app.use(cookieParser());

  // Единая валидация входящих DTO.
  app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
  );

  // Все маршруты будут начинаться с /api/v1.
  app.setGlobalPrefix('api/v1');

  app.enableShutdownHooks();

  const port = Number(process.env.AUTH_SERVICE_PORT || 3003);

  await app.listen(port);

  logger.log(`Auth Service is running on port ${port}`);
}

bootstrap();
