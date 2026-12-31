import {
    HttpException,
    HttpStatus,
    Injectable,
    Logger,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomInt, createHash } from 'crypto';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';
import { RefreshTokenService } from './refresh-token.service';

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        private readonly users: UsersService,
        private readonly jwt: JwtService,
        private readonly refresh: RefreshTokenService,
        private readonly redis: RedisService,
        private readonly mail: MailService,
    ) {}

    async register(email: string, password: string) {
        const existingUser = await this.users.findByEmail(email);

        if (existingUser) {
            throw new HttpException('Email already registered', HttpStatus.CONFLICT);
        }

        const user = await this.users.create({
            email,
            passwordHash: await bcrypt.hash(password, 12),
            role: 'user',
        });

        return {
            id: user.id,
            email: user.email,
            role: user.role,
        };
    }

    async login(email: string, password: string, ip: string) {
        let attempts: number;

        try {
            attempts = await this.redis.incrementWithExpiry(
                `rate-limit:login:${ip}`,
                60,
            );
        } catch (error) {
            this.logger.error(
                `Redis login rate limit failed: ${(error as Error).message}`,
            );

            throw new HttpException(
                'Authentication temporarily unavailable',
                HttpStatus.SERVICE_UNAVAILABLE,
            );
        }

        if (attempts > 5) {
            throw new HttpException(
                'Too many login attempts',
                HttpStatus.TOO_MANY_REQUESTS,
            );
        }

        const user = await this.users.findByEmail(email);

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            throw new UnauthorizedException('Invalid credentials');
        }

        return this.issueTokens(user);
    }

    private async issueTokens(user: any) {
        const accessToken = await this.jwt.signAsync({
            sub: user.id,
            email: user.email,
            role: user.role,
        });

        const rawRefreshToken = `${user.id}.${randomBytes(48).toString('hex')}`;

        await this.refresh.store(user.id, rawRefreshToken);

        return {
            accessToken,
            refreshToken: rawRefreshToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
            },
        };
    }

    async refreshSession(raw: string) {
        const userId = this.refresh.extractUserId(raw);

        if (!userId || !(await this.refresh.verify(userId, raw))) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const user = await this.users.findById(userId);

        if (!user) {
            throw new UnauthorizedException();
        }

        await this.refresh.revoke(userId);

        return this.issueTokens(user);
    }

    async logout(raw?: string) {
        if (raw) {
            const userId = this.refresh.extractUserId(raw);

            if (userId) {
                await this.refresh.revoke(userId);
            }
        }

        return { success: true };
    }

    async forgotPassword(email: string) {
        const user = await this.users.findByEmail(email);

        if (user) {
            const code = String(randomInt(100000, 1000000));

            const hash = createHash('sha256')
                .update(code)
                .digest('hex');

            await this.redis.set(
                `password-reset:${user.id}`,
                hash,
                600,
            );

            await this.mail.sendResetCode(email, code);
        }

        return {
            message: 'If the account exists, a recovery code has been sent',
        };
    }

    async resetPassword(
        email: string,
        code: string,
        newPassword: string,
    ) {
        const user = await this.users.findByEmail(email);

        if (!user) {
            throw new UnauthorizedException('Invalid code');
        }

        const attempts = await this.redis.incrementWithExpiry(
            `password-reset-attempts:${user.id}`,
            600,
        );

        if (attempts > 5) {
            throw new HttpException(
                'Too many attempts',
                HttpStatus.TOO_MANY_REQUESTS,
            );
        }

        const hash = createHash('sha256')
            .update(code)
            .digest('hex');

        const isValid = await this.redis.consumeIfMatches(
            `password-reset:${user.id}`,
            hash,
        );

        if (!isValid) {
            throw new UnauthorizedException('Invalid or expired code');
        }

        user.passwordHash = await bcrypt.hash(newPassword, 12);

        await this.users.update(user);

        await this.refresh.revoke(user.id);

        await this.redis.del(
            `password-reset-attempts:${user.id}`,
        );

        return { success: true };
    }
}