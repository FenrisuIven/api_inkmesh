import {
  Controller,
  Post,
  Param,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';
import { Auth0Id } from '../auth/decorators/auth0-id.decorator';
import { DRAFT_MESSAGES } from '@inkmesh/contracts';

@Controller('projects/:projectId/draft')
@UseGuards(JwtCheckGuard)
export class DraftsController {
  constructor(
    @Inject('DRAFTS_SERVICE') private readonly draftsClient: ClientProxy,
  ) {}

  @Post('reset')
  async resetDraft(
    @Auth0Id() auth0Id: string,
    @Param('projectId') projectId: string,
  ) {
    return await firstValueFrom(
      this.draftsClient.send(
        { cmd: DRAFT_MESSAGES.RESET },
        { projectId, auth0Id },
      ),
    );
  }
}
