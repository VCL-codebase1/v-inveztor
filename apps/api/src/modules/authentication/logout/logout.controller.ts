import {
  BadRequestException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { LogoutRateGuard } from './logout-rate.guard';
import { LogoutService } from './logout.service';

@Controller('auth')
export class LogoutController {
  constructor(private readonly sessions: LogoutService) {}

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(LogoutRateGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    if (Number(request.get('Content-Length') ?? 0) > 0 || request.get('Transfer-Encoding')) {
      throw new BadRequestException();
    }
    const result = await this.sessions.logout(
      request.get('Authorization'),
      request.get('X-Request-Id') ?? '',
    );
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'unauthorized') {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
  }
}
