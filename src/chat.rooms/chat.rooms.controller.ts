import {
  Controller,
  Get,
  Delete,
  Param,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';
import { Auth0Id } from '../auth/decorators/auth0-id.decorator';
import { CHAT_MESSAGES } from '@inkmesh/contracts';

@Controller('projects/:projectId/chat-rooms')
@UseGuards(JwtCheckGuard)
export class ChatRoomsController {
  constructor(
    @Inject('CHAT_ROOMS_SERVICE') private readonly chatRoomsClient: ClientProxy,
  ) {}

  @Get()
  async getArchivedRooms(
    @Param('projectId') projectId: string,
    @Auth0Id() auth0Id: string,
  ) {
    return await firstValueFrom(
      this.chatRoomsClient.send(
        { cmd: CHAT_MESSAGES.GET_ARCHIVED_ROOMS },
        { projectId, auth0Id },
      ),
    );
  }

  @Delete(':roomId')
  async deleteArchivedRoom(
    @Param('roomId') roomId: string,
    @Auth0Id() auth0Id: string,
  ) {
    return await firstValueFrom(
      this.chatRoomsClient.send(
        { cmd: CHAT_MESSAGES.DELETE_ARCHIVED_ROOM },
        { roomId, auth0Id },
      ),
    );
  }
}
