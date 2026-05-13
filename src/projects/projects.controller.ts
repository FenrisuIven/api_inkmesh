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
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';
import { Auth0Id } from '../auth/decorators/auth0-id.decorator';

@Controller('projects')
@UseGuards(JwtCheckGuard)
export class ProjectsController {
  constructor(
    @Inject('PROJECTS_SERVICE') private readonly projectsClient: ClientProxy,
  ) {}

  @Post()
  async createProject(
    @Auth0Id() auth0Id: string,
    @Body() data: any,
  ) {
    return await firstValueFrom(
      this.projectsClient.send({ cmd: 'create-project' }, { ...data, ownerId: auth0Id }),
    );
  }

  @Get('me')
  async getMyProjects(@Auth0Id() auth0Id: string) {
    return await firstValueFrom(
      this.projectsClient.send({ cmd: 'get-my-projects' }, auth0Id),
    );
  }

  @Get(':projectId/members')
  async getProjectMembers(@Param('projectId') projectId: string) {
    return await firstValueFrom(
      this.projectsClient.send({ cmd: 'get-project-members' }, projectId),
    );
  }

  @Post(':projectId/members')
  async addProjectMember(
    @Param('projectId') projectId: string,
    @Body() body: { memberId: string; role: 'OWNER' | 'MODERATOR' | 'WRITER' },
  ) {
    return await firstValueFrom(
      this.projectsClient.send(
        { cmd: 'add-project-member' },
        { projectId, ...body },
      ),
    );
  }
}
