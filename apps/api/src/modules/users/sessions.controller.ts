import {
  BadRequestException,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  NotFoundException,
  Param,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import type { Request, Response } from 'express';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import { DatabaseService } from '../../database/database.service';

function parseLimit(v: unknown) {
  if (v === undefined) return 20;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 100) throw new BadRequestException();
  return n;
}
function parseCursor(v: unknown) {
  if (v === undefined) return undefined;
  if (typeof v !== 'string' || v.length === 0) throw new BadRequestException();
  return v;
}
function requireUuid(v: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v))
    throw new BadRequestException();
  return v;
}
function auth<T>(
  result: T | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor',
  res: Response,
) {
  if (result === 'unauthorized') {
    res.setHeader('WWW-Authenticate', 'Bearer');
    throw new UnauthorizedException();
  }
  if (result === 'forbidden') throw new ForbiddenException();
  if (result === 'not_found') throw new NotFoundException();
  if (result === 'conflict') throw new ConflictException();
  if (result === 'bad_cursor') throw new BadRequestException();
  return result as T;
}

@Controller('users')
@UseGuards(AccessSessionRateGuard)
export class SessionsController {
  constructor(private readonly db: DatabaseService) {}

  @Get('me/sessions')
  async list(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    const result = auth(
      await this.db.listCurrentUserSessions(
        request.get('Authorization') ?? '',
        parseCursor(cursor),
        parseLimit(limit),
      ),
      response,
    );
    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['SessionListResponse'];
  }

  @Delete('me/sessions/:sessionId')
  async revoke(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('sessionId') sessionId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(sessionId);
    auth(
      await this.db.revokeCurrentUserSession(
        request.get('Authorization') ?? '',
        sessionId,
        requestId,
      ),
      response,
    );
    response.status(204);
  }
}
