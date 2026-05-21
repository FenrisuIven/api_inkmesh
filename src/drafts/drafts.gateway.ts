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
import { DRAFT_EVENTS, DRAFT_MESSAGES } from '@inkmesh/contracts';
import type { DraftUpdatePayload } from '@inkmesh/contracts';

@WebSocketGateway({
  cors: {
    origin: ['https://client.inkmesh.pp.ua', 'http://localhost:3000'],
    credentials: true,
  },
  namespace: 'drafts',
})
export class DraftsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(DraftsGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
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

  @SubscribeMessage(DRAFT_EVENTS.JOIN)
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: string },
  ) {
    const auth0Id = this.getAuth0Id(client);
    const { projectId } = data;

    try {
      // 1. Verify access via DRAFTS_SERVICE (which has UsersRepository)
      const { isMember } = await firstValueFrom(
        this.draftsClient.send({ cmd: 'verify-draft-access' }, { projectId, auth0Id }),
      );

      if (!isMember) {
        client.emit('error', { message: 'Unauthorized: Not a project member' });
        return;
      }

      // 2. Join the room
      const room = `draft:${projectId}`;
      await client.join(room);

      // 3. Get initial state
      const content = await firstValueFrom(
        this.draftsClient.send({ cmd: DRAFT_MESSAGES.GET_CONTENT }, { projectId, auth0Id }),
      );

      client.emit(DRAFT_EVENTS.INITIAL_STATE, { content });
      this.logger.log(`User ${auth0Id} joined draft room ${room}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : (error?.message || String(error));
      this.logger.error(`Error joining draft: ${errorMessage}`);
      client.emit('error', { message: `Failed to join draft session: ${errorMessage}` });
    }
  }

  @SubscribeMessage(DRAFT_EVENTS.UPDATE)
  async handleUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: DraftUpdatePayload,
  ) {
    const auth0Id = this.getAuth0Id(client);
    const room = `draft:${payload.projectId}`;

    // 1. Broadcast to others in the room immediately
    client.to(room).emit(DRAFT_EVENTS.UPDATE, payload);

    // 2. Persist to memory buffer in services_inkmesh
    this.draftsClient.emit({ cmd: DRAFT_MESSAGES.UPDATE_MEMORY }, { ...payload, auth0Id });
  }

  private getAuth0Id(client: Socket): string | undefined {
    // Try to get token from header or cookie
    const authHeader = client.handshake.headers.authorization;
    let token: string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else {
      // Socket.io handshake might have cookies in headers.cookie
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
