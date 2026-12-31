import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ApiGatewayController } from './api-gateway.controller';
import { GatewayProxyService } from './gateway-proxy.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    HttpModule.register({
      timeout: 2000,
      maxRedirects: 0,
    }),
  ],
  controllers: [ApiGatewayController],
  providers: [GatewayProxyService],
})
export class ApiGatewayModule {}
