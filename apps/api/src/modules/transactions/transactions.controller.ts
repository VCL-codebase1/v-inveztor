import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../database/database.service';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import {
  AccessSessionGuard,
  authenticatedUser,
  type AuthenticatedRequest,
} from '../authentication/access-session.guard';

type TransactionStatus = components['schemas']['Transaction']['status'];

const transactionStatuses = {
  pending: true,
  processing: true,
  succeeded: true,
  failed: true,
  reversed: true,
  requires_action: true,
} satisfies Record<TransactionStatus, true>;

@Controller('transactions')
@UseGuards(AccessSessionRateGuard, AccessSessionGuard)
export class TransactionsController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: Record<string, unknown>,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['TransactionListResponse']> {
    if (Object.keys(query).some((key) => key !== 'status' && key !== 'cursor' && key !== 'limit')) {
      throw new BadRequestException();
    }
    const { status, cursor, limit } = query;
    if (
      status !== undefined &&
      (typeof status !== 'string' || !Object.hasOwn(transactionStatuses, status))
    ) {
      throw new BadRequestException();
    }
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

    const result = await this.db.listTransactions(request[authenticatedUser].id, {
      status: status as TransactionStatus | undefined,
      cursor,
      limit: limit === undefined ? 20 : Number(limit),
    });
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'bad_cursor') throw new BadRequestException();
    return { success: true, data: result, meta: { requestId } };
  }
}
