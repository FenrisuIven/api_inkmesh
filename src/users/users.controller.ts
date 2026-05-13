import {
  Controller,
  Get,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';

@Controller('users')
@UseGuards(JwtCheckGuard)
export class UsersController {
  constructor(
    @Inject('USERS_SERVICE') private readonly usersClient: ClientProxy,
  ) {}

  @Get('all')
  async getAllUsers() {
    return await firstValueFrom(
      this.usersClient.send({ cmd: 'get-all-users' }, {}),
    );
  }
}
