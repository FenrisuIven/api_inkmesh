import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import * as Contracts from '@inkmesh/contracts';
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';
import { Auth0Id } from '../auth/decorators/auth0-id.decorator';

@Controller('document')
@UseGuards(JwtCheckGuard)
export class DocumentsController {
  constructor(
    @Inject('DOCUMENTS_SERVICE') private readonly documentsClient: ClientProxy,
  ) {}

  @Post()
  async createDocument(
    @Auth0Id() auth0Id: string,
    @Body() data: { projectId: string; name: string },
  ) {
    return await firstValueFrom(
      this.documentsClient.send(
        { cmd: 'create-document' },
        { ...data, ownerId: auth0Id },
      ),
    );
  }

  @Get('project/:projectId')
  async getProjectDocuments(
    @Param('projectId') projectId: string,
  ) {
    return await firstValueFrom(
      this.documentsClient.send({ cmd: 'get-project-documents' }, projectId),
    );
  }

  @Post(':docId/session/init')
  async initSession(
    @Param('docId') docId: string,
  ): Promise<Contracts.SessionInitResponse> {
    return await firstValueFrom(
      this.documentsClient.send(
        { cmd: Contracts.DOCUMENT_MESSAGES.INIT_SESSION },
        { docId },
      ),
    );
  }

  @Post(':docId/sync')
  async sync(
    @Param('docId') docId: string,
    @Body() payload: Contracts.SyncPayload,
  ): Promise<Contracts.SyncResponse> {
    return await firstValueFrom(
      this.documentsClient.send(
        { cmd: Contracts.DOCUMENT_MESSAGES.SYNC },
        { docId, ...payload },
      ),
    );
  }
}
