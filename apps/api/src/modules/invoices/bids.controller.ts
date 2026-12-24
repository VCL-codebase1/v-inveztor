import {
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { isUUID } from 'class-validator';
import type { Request, Response } from 'express';
import { DatabaseService } from '../../database/database.service';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';

@Controller('bids')
@UseGuards(AccessSessionRateGuard)
export class BidsController {
  constructor(private readonly db: DatabaseService) {}

  @Get(':bidId')
  async getBid(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('bidId') bidId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!isUUID(bidId)) throw new BadRequestException();
    const result = await this.db.getBid(request.get('Authorization'), bidId);
    return this.bidResponse(result, response, requestId);
  }

  @Post(':bidId/withdraw')
  async withdrawBid(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('bidId') bidId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!isUUID(bidId)) throw new BadRequestException();
    const result = await this.db.withdrawBid(request.get('Authorization'), bidId, requestId);
    response.status(200);
    return this.bidResponse(result, response, requestId);
  }

  private bidResponse(
    result: components['schemas']['Bid'] | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict',
    response: Response,
    requestId: string,
  ) {
    if (result === 'unauthorized') {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'not_found') throw new NotFoundException();
    if (result === 'conflict') throw new ConflictException();

    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['BidResponse'];
  }
}
