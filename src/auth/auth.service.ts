import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class AuthService {
  constructor(
    @Inject('USERS_SERVICE') private readonly usersClient: ClientProxy,
  ) {}

  async syncUser(auth0Id: string, username: string): Promise<unknown> {
    const payload = {
      auth0Id,
      username,
    };
    return firstValueFrom(
      this.usersClient.send({ cmd: 'create-member' }, payload),
    );
  }

  async getMemberByAuth0Id(auth0Id: string): Promise<unknown> {
    return firstValueFrom(
      this.usersClient.send({ cmd: 'find-by-auth0-id' }, auth0Id),
    );
  }
}
