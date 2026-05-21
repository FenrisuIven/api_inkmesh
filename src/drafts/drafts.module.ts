import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DraftsController } from './drafts.controller';
import { DraftsGateway } from './drafts.gateway';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'DRAFTS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP as const,
          options: {
            host: configService.get<string>(
              'DRAFTS_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('DRAFTS_SERVICE_PORT', 4004),
          },
        }),
      },
    ]),
    AuthModule,
  ],
  controllers: [DraftsController],
  providers: [DraftsGateway],
})
export class DraftsModule {}
