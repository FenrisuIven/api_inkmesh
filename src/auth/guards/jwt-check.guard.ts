import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { auth } from 'express-oauth2-jwt-bearer';

@Injectable()
export class JwtCheckGuard implements CanActivate {
  private checkJwt;

  constructor(private readonly configService: ConfigService) {
    this.checkJwt = auth({
      audience: this.configService.get('AUTH0_AUDIENCE'),
      issuerBaseURL: `https://${this.configService.get('AUTH0_DOMAIN')}/`,
      tokenSigningAlg: 'RS256',
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    try {
      await new Promise<void>((resolve, reject) => {
        this.checkJwt(request, response, (error: any) => {
          if (error) {
            return reject(error);
          }
          resolve();
        });
      });
      return true;
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }
}
