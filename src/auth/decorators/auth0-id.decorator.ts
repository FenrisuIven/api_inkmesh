import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { AuthResult } from 'express-oauth2-jwt-bearer';

interface RequestWithAuth extends Request {
  auth?: AuthResult;
}

export const Auth0Id = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<RequestWithAuth>();
    return request.auth?.payload?.sub;
  },
);
