import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { JwtCheckGuard } from './auth/guards/jwt-check.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { Roles } from './auth/decorators/roles.decorator';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('project/:projectId/secure')
  @UseGuards(JwtCheckGuard, RolesGuard)
  @Roles('admin', 'member')
  getSecureHello(@Param('projectId') projectId: string): string {
    return `Access granted to project ${projectId}`;
  }
}
