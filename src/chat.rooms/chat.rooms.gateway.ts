import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import * as jwt from 'jsonwebtoken';
import { CHAT_EVENTS, CHAT_MESSAGES } from '@inkmesh/contracts';
import type { MessageDto } from '@inkmesh/contracts';

@WebSocketGateway({
  cors: {
    origin: ['https://client.inkmesh.pp.ua', 'http://localhost:3000'],
    credentials: true,
  },
  namespace: 'chat-rooms',
})
export class ChatRoomsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatRoomsGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    @Inject('CHAT_ROOMS_SERVICE') private readonly chatRoomsClient: ClientProxy,
    @Inject('DRAFTS_SERVICE') private readonly draftsClient: ClientProxy,
  ) {}

  async handleConnection(client: Socket) {
    const auth0Id = this.getAuth0Id(client);
    if (!auth0Id) {
      this.logger.warn(`Client ${client.id} failed authentication`);
      client.disconnect();
      return;
    }
    this.logger.log(`Client ${client.id} connected (User: ${auth0Id})`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client ${client.id} disconnected`);
  }

  @SubscribeMessage(CHAT_EVENTS.JOIN)
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: string },
  ) {
    const auth0Id = this.getAuth0Id(client);
    const { projectId } = data;

    try {
      // 1. Verify access via DRAFTS_SERVICE (same permissions as Draft mode)
      const { isMember } = await firstValueFrom(
        this.draftsClient.send({ cmd: 'verify-draft-access' }, { projectId, auth0Id }),
      );

      if (!isMember) {
        client.emit(CHAT_EVENTS.ERROR, { message: 'Unauthorized: Not a project member' });
        return;
      }

      // 2. Join the socket room
      const room = `chat:${projectId}`;
      await client.join(room);

      // 3. Get chat history
      const history = await firstValueFrom(
        this.chatRoomsClient.send({ cmd: 'get-chat-history' }, { projectId }),
      );

      client.emit(CHAT_EVENTS.HISTORY, history);
      this.logger.log(`User ${auth0Id} joined chat room ${room}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : (error?.message || String(error));
      this.logger.error(`Error joining chat: ${errorMessage}`);
      client.emit(CHAT_EVENTS.ERROR, { message: `Failed to join chat session: ${errorMessage}` });
    }
  }

  @SubscribeMessage(CHAT_EVENTS.MESSAGE)
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: string; content: string },
  ) {
    const auth0Id = this.getAuth0Id(client);
    const room = `chat:${data.projectId}`;

    try {
      // 1. Persist to DB via Services
      const message: MessageDto = await firstValueFrom(
        this.chatRoomsClient.send(
          { cmd: CHAT_MESSAGES.SAVE_MESSAGE },
          { projectId: data.projectId, auth0Id, content: data.content },
        ),
      );

      // 2. Broadcast to everyone in the room (including sender)
      this.server.to(room).emit(CHAT_EVENTS.MESSAGE, message);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : (error?.message || String(error));
      this.logger.error(`Error sending message: ${errorMessage}`);
      client.emit(CHAT_EVENTS.ERROR, { message: `Failed to send message: ${errorMessage}` });
    }
  }

  private getAuth0Id(client: Socket): string | undefined {
    const authHeader = client.handshake.headers.authorization;
    let token: string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else {
      const cookies = client.handshake.headers.cookie;
      if (cookies) {
        const match = cookies.match(/access_token=([^;]+)/);
        if (match) token = match[1];
      }
    }

    if (!token) return undefined;

    try {
      const decoded = jwt.decode(token) as any;
      return decoded?.sub;
    } catch (e) {
      return undefined;
    }
  }
}
