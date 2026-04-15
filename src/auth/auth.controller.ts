import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserSyncDto } from './dto/user-sync.dto';
import { HeaderApiKeyGuard } from './guards/header-api-key.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sync')
  @UseGuards(HeaderApiKeyGuard)
  async syncUser(@Body() userSyncDto: UserSyncDto) {
    return this.authService.syncUser(
      userSyncDto.auth0Id,
      userSyncDto.email,
      userSyncDto.username,
    );
  }
}
