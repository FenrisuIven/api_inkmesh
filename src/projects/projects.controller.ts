import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';
import { Auth0Id } from '../auth/decorators/auth0-id.decorator';
import { PROJECT_MESSAGES } from '@inkmesh/contracts';

@Controller('projects')
@UseGuards(JwtCheckGuard)
export class ProjectsController {
  constructor(
    @Inject('PROJECTS_SERVICE') private readonly projectsClient: ClientProxy,
  ) {}

  @Post()
  async createProject(@Auth0Id() auth0Id: string, @Body() data: any) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.CREATE, {
        ...data,
        ownerId: auth0Id,
      }),
    );
  }

  @Get('me')
  async getMyProjects(@Auth0Id() auth0Id: string) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.GET_MY, auth0Id),
    );
  }

  @Get(':projectId/members')
  async getProjectMembers(@Param('projectId') projectId: string) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.GET_MEMBERS, projectId),
    );
  }

  @Post(':projectId/members')
  async addProjectMember(
    @Param('projectId') projectId: string,
    @Body() body: { memberId: string; role: 'OWNER' | 'MODERATOR' | 'WRITER' },
  ) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.ADD_MEMBER, {
        projectId,
        ...body,
      }),
    );
  }

  @Get(':projectId/characters')
  async getProjectCharacters(@Param('projectId') projectId: string) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.GET_CHARACTERS, projectId),
    );
  }

  @Post(':projectId/characters')
  async linkCharacter(
    @Auth0Id() auth0Id: string,
    @Param('projectId') projectId: string,
    @Body() body: { characterId: string },
  ) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.LINK_CHARACTER, {
        projectId,
        auth0Id,
        ...body,
      }),
    );
  }

  @Delete(':projectId/characters/:characterId')
  async unlinkCharacter(
    @Auth0Id() auth0Id: string,
    @Param('projectId') projectId: string,
    @Param('characterId') characterId: string,
  ) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.UNLINK_CHARACTER, {
        projectId,
        characterId,
        auth0Id,
      }),
    );
  }

  @Get('character/:characterId')
  async getProjectsByCharacter(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
  ) {
    return await firstValueFrom(
      this.projectsClient.send(PROJECT_MESSAGES.GET_BY_CHARACTER, {
        characterId,
        auth0Id,
      }),
    );
  }
}
