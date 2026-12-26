import { Body, Controller, Cookies, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { Public } from './decorators/public.decorator.js';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { CsrfGuard } from './guards/csrf.guard.js';
import { ApiHeader } from '@nestjs/swagger';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) { }

  private get refreshCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.configService.getOrThrow('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/auth',
    }
  }

  @Throttle({ default: { limit: 3 } })
  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto)
  }

  @ApiHeader({ name: 'x-csrf-protection', required: true, enum: ['1'] })
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: 5 } })
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: LoginDto
  ) {
    const { accessToken, refreshToken, expiresAt } = await this.authService.login(dto)

    res.cookie('refreshToken', refreshToken, {
      ...this.refreshCookieOptions,
      expires: expiresAt
    })

    return { accessToken }
  }

  @ApiHeader({ name: 'x-csrf-protection', required: true, enum: ['1'] })
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: 20 } })
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Res({ passthrough: true }) res: Response,
    @Cookies('refreshToken') refreshToken?: string,
  ) {
    const result = await this.authService.refresh(refreshToken)

    res.cookie('refreshToken', result.refreshToken, {
      ...this.refreshCookieOptions,
      expires: result.expiresAt
    })

    return { accessToken: result.accessToken }
  }

  @ApiHeader({ name: 'x-csrf-protection', required: true, enum: ['1'] })
  @UseGuards(CsrfGuard)
  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Res({ passthrough: true }) res: Response,
    @Cookies('refreshToken') refreshToken?: string,
  ) {
    await this.authService.logout(refreshToken)
    res.clearCookie('refreshToken', this.refreshCookieOptions)
  }
}
