import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { MailModule } from '../mail/mail.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RefreshTokenService } from './refresh-token.service';
import { RateLimitService } from './rate-limit.service';
import { JwtStrategy } from './jwt.strategy';
@Module({ imports: [UsersModule, MailModule, PassportModule, JwtModule.register({ secret: process.env.JWT_ACCESS_SECRET || 'dev-secret-change-me', signOptions: { expiresIn: process.env.JWT_ACCESS_TTL || '15m' } })], controllers: [AuthController], providers: [AuthService, RefreshTokenService, RateLimitService, JwtStrategy], exports: [JwtModule] })
export class AuthModule {}
