import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Patch,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import type { Request, Response } from 'express';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import {
  AccessSessionGuard,
  authenticatedUser,
  type AuthenticatedRequest,
} from '../authentication/access-session.guard';
import { AccessSessionService } from '../authentication/access-session.service';
import { parseProfileUpdate } from './profile-update';

@Controller('users')
@UseGuards(AccessSessionRateGuard)
export class CurrentUserController {
  constructor(private readonly sessions: AccessSessionService) {}

  @Get('me')
  @UseGuards(AccessSessionGuard)
  getCurrentUser(
    @Req() request: AuthenticatedRequest,
    @Headers('x-request-id') requestId: string,
  ): components['schemas']['UserResponse'] {
    return { success: true, data: request[authenticatedUser], meta: { requestId } };
  }

  @Patch('me')
  async updateCurrentUser(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['UserResponse']> {
    if (!request.is('application/json')) throw new BadRequestException();
    const changes = parseProfileUpdate(body);
    const user = await this.sessions.updateCurrentUser(
      request.get('Authorization'),
      changes,
      requestId,
    );
    if (user === 'unauthorized') {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    if (user === 'forbidden') throw new ForbiddenException();
    return { success: true, data: user, meta: { requestId } };
  }
}
