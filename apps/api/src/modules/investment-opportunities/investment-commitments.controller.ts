import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  NotFoundException,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { isUUID } from 'class-validator';
import { DatabaseService } from '../../database/database.service';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import {
  AccessSessionGuard,
  authenticatedUser,
  type AuthenticatedRequest,
} from '../authentication/access-session.guard';

@Controller('investment-commitments')
@UseGuards(AccessSessionRateGuard, AccessSessionGuard)
export class InvestmentCommitmentsController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: Record<string, unknown>,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['InvestmentCommitmentListResponse']> {
    if (Object.keys(query).some((key) => key !== 'cursor' && key !== 'limit')) {
      throw new BadRequestException();
    }
    const { cursor, limit } = query;
    if (
      cursor !== undefined &&
      (typeof cursor !== 'string' || cursor.length === 0 || cursor.length > 130)
    ) {
      throw new BadRequestException();
    }
    if (
      limit !== undefined &&
      (typeof limit !== 'string' || !/^(?:[1-9][0-9]?|100)$/.test(limit))
    ) {
      throw new BadRequestException();
    }

    const result = await this.db.listInvestmentCommitments(request[authenticatedUser].id, {
      cursor,
      limit: limit === undefined ? 20 : Number(limit),
    });
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'bad_cursor') throw new BadRequestException();
    return { success: true, data: result, meta: { requestId } };
  }

  @Get(':commitmentId')
  async get(
    @Req() request: AuthenticatedRequest,
    @Param('commitmentId') commitmentId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['InvestmentCommitmentResponse']> {
    if (!isUUID(commitmentId)) throw new BadRequestException();
    const result = await this.db.getInvestmentCommitment(
      request[authenticatedUser].id,
      commitmentId,
    );
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'not_found') throw new NotFoundException();
    return { success: true, data: result, meta: { requestId } };
  }
}
