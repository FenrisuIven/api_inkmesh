import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Request } from 'express';
import { AuthResult } from 'express-oauth2-jwt-bearer';
import { ROLES_KEY } from '../decorators/roles.decorator';

interface RequestWithAuth extends Request {
  auth?: AuthResult;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @Inject('USERS_SERVICE') private readonly usersClient: ClientProxy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    const user = request.auth; // express-oauth2-jwt-bearer adds payload here
    const params = request.params;

    if (!user || !user.payload?.sub) {
      return false;
    }

    const auth0Id = user.payload.sub;
    const projectId = params.projectId;

    if (!projectId) {
      // If no projectId is present, we might be checking global roles or it's a misconfiguration
      // For now, based on requirements, we expect projectId for context-bound roles
      return false;
    }

    const payload = {
      auth0Id,
      projectId,
      requiredRoles,
    };

    try {
      const hasRole = await firstValueFrom<boolean>(
        this.usersClient.send({ cmd: 'check-project-role' }, payload),
      );

      if (!hasRole) {
        throw new ForbiddenException('Insufficient permissions');
      }

      return true;
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new ForbiddenException('Error checking permissions');
    }
  }
}
