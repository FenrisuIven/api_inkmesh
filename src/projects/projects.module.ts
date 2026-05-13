import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ProjectsController } from './projects.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'PROJECTS_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP as const,
          options: {
            host: configService.get<string>(
              'PROJECTS_SERVICE_HOST',
              'localhost',
            ),
            port: configService.get<number>('PROJECTS_SERVICE_PORT', 4003),
          },
        }),
      },
    ]),
    AuthModule,
  ],
  controllers: [ProjectsController],
})
export class ProjectsModule {}
