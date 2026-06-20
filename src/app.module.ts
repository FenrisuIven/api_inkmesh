import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { DocumentsModule } from './documents/documents.module';
import { CharactersModule } from './characters/characters.module';
import { ProjectsModule } from './projects/projects.module';
import { UsersModule } from './users/users.module';
import { DraftsModule } from './drafts/drafts.module';
import { ChatRoomsModule } from './chat.rooms/chat.rooms.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    DocumentsModule,
    CharactersModule,
    ProjectsModule,
    UsersModule,
    DraftsModule,
    ChatRoomsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
