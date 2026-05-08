import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CharactersController } from './characters.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'CHARACTERS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP as const,
          options: {
            host: configService.get<string>(
              'CHARACTERS_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('CHARACTERS_SERVICE_PORT', 4006),
          },
        }),
      },
    ]),
    AuthModule,
  ],
  controllers: [CharactersController],
})
export class CharactersModule {}
