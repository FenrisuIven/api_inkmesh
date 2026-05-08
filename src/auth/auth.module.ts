import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtCheckGuard } from './guards/jwt-check.guard';
import { RolesGuard } from './guards/roles.guard';
import { HeaderApiKeyGuard } from './guards/header-api-key.guard';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'USERS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP as const,
          options: {
            host: configService.get<string>('USERS_SERVICE_HOST', 'localhost'),
            port: configService.get<number>('USERS_SERVICE_PORT', 4005),
          },
        }),
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtCheckGuard, RolesGuard, HeaderApiKeyGuard],
  exports: [
    AuthService,
    JwtCheckGuard,
    RolesGuard,
    HeaderApiKeyGuard,
    ClientsModule,
  ],
})
export class AuthModule {}
