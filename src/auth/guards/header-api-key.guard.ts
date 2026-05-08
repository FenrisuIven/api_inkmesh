import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class HeaderApiKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.headers['x-api-key'];

    const syncSecret = this.configService.get<string>('AUTH0_SYNC_SECRET');

    if (!syncSecret) {
      throw new UnauthorizedException('Sync secret is not configured');
    }

    if (apiKey !== syncSecret) {
      throw new UnauthorizedException('Invalid API Key');
    }

    return true;
  }
}
