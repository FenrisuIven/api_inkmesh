import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Query,
  Res,
  UnauthorizedException,
  Req,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { AuthService } from './auth.service';
import { UserSyncDto } from './dto/user-sync.dto';
import { HeaderApiKeyGuard } from './guards/header-api-key.guard';
import { JwtCheckGuard } from './guards/jwt-check.guard';
import { Auth0Id } from './decorators/auth0-id.decorator';

interface Auth0TokenResponse {
  access_token: string;
  id_token: string;
  scope: string;
  expires_in: number;
  token_type: string;
  error?: string;
  error_description?: string;
}

interface Auth0IdTokenPayload {
  sub: string;
  email: string;
  name?: string;
  nickname?: string;
  [key: string]: unknown;
}

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger('AuthController');

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('sync')
  @UseGuards(HeaderApiKeyGuard)
  async syncUser(@Body() userSyncDto: UserSyncDto): Promise<unknown> {
    return this.authService.syncUser(userSyncDto.auth0Id, userSyncDto.username);
  }

  @Get('me')
  @UseGuards(JwtCheckGuard)
  async getMe(@Auth0Id() auth0Id: string): Promise<unknown> {
    const member = await this.authService.getMemberByAuth0Id(auth0Id);
    if (!member) {
      throw new UnauthorizedException('Member not found');
    }
    return member;
  }

  @Get('login')
  login(
    @Query('redirect') redirect: string,
    @Query('scope') scope: string,
    @Res() res: Response,
  ): void {
    const domain = this.configService.get<string>('AUTH0_DOMAIN') ?? '';
    const clientId = this.configService.get<string>('AUTH0_CLIENT_ID') ?? '';
    const audience = this.configService.get<string>('AUTH0_AUDIENCE') ?? '';
    const callbackUrl =
      this.configService.get<string>('AUTH0_CALLBACK_URL') ?? '';

    const url = `https://${domain}/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
      `${callbackUrl}?redirect=${redirect || 'dashboard'}`,
    )}&scope=openid profile email&audience=${audience}${scope && scope === 'register' ? `&screen_hint=signup&prompt=login` : ''}`;

    return res.redirect(url);
  }

  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('redirect') redirect: string,
    @Res() res: Response,
  ): Promise<void> {
    if (!code) {
      throw new UnauthorizedException('No code provided');
    }

    const domain = this.configService.get<string>('AUTH0_DOMAIN') ?? '';
    const clientId = this.configService.get<string>('AUTH0_CLIENT_ID') ?? '';
    const clientSecret =
      this.configService.get<string>('AUTH0_CLIENT_SECRET') ?? '';
    const callbackUrl =
      this.configService.get<string>('AUTH0_CALLBACK_URL') ?? '';
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ||
      'https://client.inkmesh.pp.ua';
    const apiUrl = this.configService.get<string>('API_URL') ?? '';
    const cookieDomain = this.configService.get<string>('COOKIE_DOMAIN');

    try {
      const tokenResponse = await fetch(`https://${domain}/oauth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: callbackUrl,
        }),
      });

      const tokens = (await tokenResponse.json()) as Auth0TokenResponse;

      if (!tokenResponse.ok) {
        throw new Error(tokens.error_description || 'Failed to exchange code');
      }

      const { access_token, id_token } = tokens;

      const decoded = jwt.decode(id_token) as Auth0IdTokenPayload | null;
      if (decoded) {
        await this.authService
          .syncUser(decoded.sub, decoded.name || decoded.nickname || '')
          .catch((err: Error) =>
            console.error('Auto-sync failed:', err.message),
          );
      }

      const isProd = frontendUrl.startsWith('https');
      const maxAge = 24 * 60 * 60 * 1000;

      res.cookie('access_token', access_token, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        domain: cookieDomain,
        maxAge,
      });

      res.cookie('is_logged_in', 'true', {
        httpOnly: false,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        domain: cookieDomain,
        maxAge,
      });

      return res.redirect(`${frontendUrl}/${redirect || 'dashboard'}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'auth_failed';
      console.error('Callback error:', message);
      return res.redirect(`${frontendUrl}/login?error=auth_failed`);
    }
  }

  @Get('logout')
  logout(@Res() res: Response): void {
    const domain = this.configService.get<string>('AUTH0_DOMAIN') ?? '';
    const clientId = this.configService.get<string>('AUTH0_CLIENT_ID') ?? '';
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ||
      'https://client.inkmesh.pp.ua';
    const cookieDomain = this.configService.get<string>('COOKIE_DOMAIN');

    res.clearCookie('access_token', { domain: cookieDomain });
    res.clearCookie('is_logged_in', { domain: cookieDomain });

    const logoutUrl = `https://${domain}/v2/logout?client_id=${clientId}&returnTo=${encodeURIComponent(
      frontendUrl,
    )}`;

    return res.redirect(logoutUrl);
  }
}
