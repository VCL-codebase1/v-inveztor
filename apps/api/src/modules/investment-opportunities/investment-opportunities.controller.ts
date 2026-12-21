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

type SourceType = components['schemas']['InvestmentOpportunity']['sourceType'];

const sourceTypes = {
  invoice_discounting: true,
  invoice_factoring: true,
  purchase_order: true,
  rent: true,
  salary: true,
} satisfies Record<SourceType, true>;

function parseListQuery(query: Record<string, unknown>) {
  if (
    Object.keys(query).some((key) => key !== 'sourceType' && key !== 'cursor' && key !== 'limit')
  ) {
    throw new BadRequestException();
  }
  const { sourceType, cursor, limit } = query;
  if (
    sourceType !== undefined &&
    (typeof sourceType !== 'string' || !Object.hasOwn(sourceTypes, sourceType))
  ) {
    throw new BadRequestException();
  }
  if (
    cursor !== undefined &&
    (typeof cursor !== 'string' || cursor.length === 0 || cursor.length > 130)
  ) {
    throw new BadRequestException();
  }
  if (limit !== undefined && (typeof limit !== 'string' || !/^(?:[1-9][0-9]?|100)$/.test(limit))) {
    throw new BadRequestException();
  }
  return {
    sourceType: sourceType as SourceType | undefined,
    cursor,
    limit: limit === undefined ? 20 : Number(limit),
  };
}

@Controller('investment-opportunities')
@UseGuards(AccessSessionRateGuard, AccessSessionGuard)
export class InvestmentOpportunitiesController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: Record<string, unknown>,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['InvestmentOpportunityListResponse']> {
    const result = await this.db.listInvestmentOpportunities(
      request[authenticatedUser].id,
      parseListQuery(query),
    );
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'bad_cursor') throw new BadRequestException();
    return { success: true, data: result, meta: { requestId } };
  }

  @Get(':opportunityId')
  async get(
    @Req() request: AuthenticatedRequest,
    @Param('opportunityId') opportunityId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['InvestmentOpportunityResponse']> {
    if (!isUUID(opportunityId)) throw new BadRequestException();
    const result = await this.db.getInvestmentOpportunity(
      request[authenticatedUser].id,
      opportunityId,
    );
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'not_found') throw new NotFoundException();
    return { success: true, data: result, meta: { requestId } };
  }
}
