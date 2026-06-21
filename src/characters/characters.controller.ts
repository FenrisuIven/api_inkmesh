import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Inject,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { firstValueFrom } from 'rxjs';
import type { Response } from 'express';
import * as Contracts from '@inkmesh/contracts';
import { JwtCheckGuard } from '../auth/guards/jwt-check.guard';
import { Auth0Id } from '../auth/decorators/auth0-id.decorator';
import sharp from 'sharp';

// Simple in-memory cache for thumbnails
const thumbnailCache = new Map<string, Buffer>();

@Controller('characters')
@UseGuards(JwtCheckGuard)
export class CharactersController {
  constructor(
    @Inject('CHARACTERS_SERVICE')
    private readonly charactersClient: ClientProxy,
  ) {}

  @Post()
  async create(
    @Auth0Id() auth0Id: string,
    @Body() dto: Contracts.CreateCharacterDto,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.CREATE, {
        auth0Id,
        dto,
      }),
    );
  }

  @Get('me')
  async getMe(@Auth0Id() auth0Id: string): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.GET_ME, {
        auth0Id,
      }),
    );
  }

  @Get('available/projects/:projectId')
  async getAvailableForProject(
    @Auth0Id() auth0Id: string,
    @Param('projectId') projectId: string,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(
        Contracts.CHARACTER_MESSAGES.GET_AVAILABLE_FOR_PROJECT,
        {
          auth0Id,
          projectId,
        },
      ),
    );
  }

  @Get(':characterId')
  async getOne(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.GET_ONE, {
        auth0Id,
        characterId,
      }),
    );
  }

  @Patch(':characterId')
  async update(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
    @Body() dto: Contracts.UpdateCharacterDto,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.UPDATE, {
        auth0Id,
        characterId,
        dto,
      }),
    );
  }

  @Patch(':characterId/visibility')
  async updateVisibility(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
    @Body() dto: Contracts.UpdateCharacterVisibilityDto,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(
        Contracts.CHARACTER_MESSAGES.UPDATE_VISIBILITY,
        {
          auth0Id,
          characterId,
          dto,
        },
      ),
    );
  }

  @Post(':characterId/images')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.IMAGES_UPLOAD, {
        auth0Id,
        characterId,
        file: {
          buffer: file.buffer,
          size: file.size,
          originalname: file.originalname,
          mimetype: file.mimetype,
        },
      }),
    );
  }

  @Delete(':characterId/images/:imageId')
  async deleteImage(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
    @Param('imageId') imageId: string,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.IMAGES_DELETE, {
        auth0Id,
        characterId,
        imageId,
      }),
    );
  }

  @Get(':characterId/images')
  async getImages(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
  ): Promise<unknown> {
    return await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.IMAGES_GET, {
        auth0Id,
        characterId,
      }),
    );
  }

  @Get(':characterId/images/:imageId')
  async downloadImage(
    @Auth0Id() auth0Id: string,
    @Param('characterId') characterId: string,
    @Param('imageId') imageId: string,
    @Query('size') size: string,
    @Res() res: Response,
  ) {
    const cacheKey = `${imageId}-${size || 'full'}`;

    if (size === 'thumbnail' && thumbnailCache.has(cacheKey)) {
      res.set('Content-Type', 'image/png');
      res.set('Cache-Control', 'public, max-age=3600');
      return res.send(thumbnailCache.get(cacheKey));
    }

    const imageBuffer = await firstValueFrom(
      this.charactersClient.send(Contracts.CHARACTER_MESSAGES.IMAGES_DOWNLOAD, {
        auth0Id,
        characterId,
        imageId,
      }),
    );

    let finalBuffer = Buffer.from(imageBuffer.data);

    if (size === 'thumbnail') {
      finalBuffer = await sharp(finalBuffer)
        .resize(200, 200, { fit: 'cover' })
        .toBuffer();

      thumbnailCache.set(cacheKey, finalBuffer);
    }

    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(finalBuffer);
  }
}

