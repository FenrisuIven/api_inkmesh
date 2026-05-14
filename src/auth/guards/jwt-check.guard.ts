import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { auth } from 'express-oauth2-jwt-bearer';
import { Request, Response } from 'express';

@Injectable()
export class JwtCheckGuard implements CanActivate {
  private checkJwt;

  constructor(private readonly configService: ConfigService) {
    this.checkJwt = auth({
      audience: this.configService.get<string>('AUTH0_AUDIENCE'),
      issuerBaseURL: `https://${this.configService.get<string>('AUTH0_DOMAIN')}/`,
      tokenSigningAlg: 'RS256',
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<
        Request & { cookies: { access_token: string } & Record<string, string> }
      >();
    const response = context.switchToHttp().getResponse<Response>();

    if (!request.headers.authorization && request.cookies?.access_token) {
      /*console.log(
        '[DEBUG] Injecting token from cookie:',
        request.cookies.access_token.substring(0, 10) + '...',
      );*/
      request.headers.authorization = `Bearer ${request.cookies.access_token}`;
    } else if (!request.headers.authorization) {
      console.log(
        '[DEBUG] No token found in header or cookie. Cookies:',
        Object.keys(request.cookies || {}),
      );
    }

    try {
      await new Promise<void>((resolve, reject) => {
        this.checkJwt(request, response, (error: unknown) => {
          if (error) {
            console.error('[DEBUG] JWT Validation Error:', error);
            if (error instanceof Error) {
              return reject(error);
            }
            return reject(
              new Error(
                typeof error === 'string' ? error : 'Authentication error',
              ),
            );
          }
          resolve();
        });
      });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new UnauthorizedException(message);
    }
  }
}
