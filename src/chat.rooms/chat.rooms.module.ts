import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ChatRoomsController } from './chat.rooms.controller';
import { ChatRoomsGateway } from './chat.rooms.gateway';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'CHAT_ROOMS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP as const,
          options: {
            host: configService.get<string>(
              'CHAT_ROOMS_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('CHAT_ROOMS_SERVICE_PORT', 4007),
          },
        }),
      },
      {
        name: 'DRAFTS_SERVICE', // Needed for access verification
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
  controllers: [ChatRoomsController],
  providers: [ChatRoomsGateway],
})
export class ChatRoomsModule {}
