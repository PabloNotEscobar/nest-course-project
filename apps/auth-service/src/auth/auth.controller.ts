import { Body, Controller, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}
  @Post('register') @ApiOperation({ summary: 'Register user' }) register(@Body() dto: RegisterDto) { return this.auth.register(dto.email, dto.password); }
  @Post('login') @ApiOperation({ summary: 'Login and issue tokens' }) async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) { const result = await this.auth.login(dto.email, dto.password, req.ip || 'unknown'); res.cookie('refreshToken', result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1/auth', maxAge: 7 * 86400000 }); const { refreshToken, ...body } = result; return body; }
  @Post('refresh') @ApiCookieAuth('refreshToken') async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) { const raw = req.cookies?.refreshToken; if (!raw) throw new UnauthorizedException(); const result = await this.auth.refreshSession(raw); res.cookie('refreshToken', result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1/auth', maxAge: 7 * 86400000 }); const { refreshToken, ...body } = result; return body; }
  @Post('logout') @ApiCookieAuth('refreshToken') async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) { await this.auth.logout(req.cookies?.refreshToken); res.clearCookie('refreshToken', { path: '/api/v1/auth' }); return { success: true }; }
  @Post('forgot-password') forgot(@Body() dto: ForgotPasswordDto) { return this.auth.forgotPassword(dto.email); }
  @Post('reset-password') reset(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.email, dto.code, dto.newPassword); }
}
