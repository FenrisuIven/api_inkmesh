import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DocumentsController } from './documents.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'DOCUMENTS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP as const,
          options: {
            host: configService.get<string>(
              'DOCUMENTS_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('DOCUMENTS_SERVICE_PORT', 4002),
          },
        }),
      },
    ]),
    AuthModule,
  ],
  controllers: [DocumentsController],
})
export class DocumentsModule {}
