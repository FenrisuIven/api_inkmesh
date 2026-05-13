import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsersController } from './users.controller';
import { AuthModule } from '../auth/auth.module';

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
            host: configService.get<string>(
              'USERS_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('USERS_SERVICE_PORT', 4005),
          },
        }),
      },
    ]),
    AuthModule,
  ],
  controllers: [UsersController],
})
export class UsersModule {}
