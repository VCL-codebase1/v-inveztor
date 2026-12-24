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
import { financingProducts } from './financing-products.catalogue';

type ProductCode = components['schemas']['FinancingProduct']['code'];

function productCursor(code: ProductCode) {
  return Buffer.from(`financing-products:v1:${code}`).toString('base64url');
}

const catalogue = [...financingProducts].sort((left, right) =>
  left.code.localeCompare(right.code, 'en'),
);
const continuationCursors = catalogue.slice(0, -1).map(({ code }) => productCursor(code));

@Controller('financing-products')
@UseGuards(AccessSessionRateGuard, AccessSessionGuard)
export class FinancingProductsController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: Record<string, unknown>,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingProductListResponse']> {
    if (!(await this.db.hasFinancingReadAccess(request[authenticatedUser].id))) {
      throw new ForbiddenException();
    }

    if (Object.keys(query).some((key) => key !== 'cursor' && key !== 'limit')) {
      throw new BadRequestException();
    }
    const { cursor, limit } = query;
    if (
      limit !== undefined &&
      (typeof limit !== 'string' || !/^(?:[1-9][0-9]?|100)$/.test(limit))
    ) {
      throw new BadRequestException();
    }

    let start = 0;
    if (cursor !== undefined) {
      const previous = typeof cursor === 'string' ? continuationCursors.indexOf(cursor) : -1;
      if (previous < 0) throw new BadRequestException();
      start = previous + 1;
    }
    const end = start + (limit === undefined ? 20 : Number(limit));
    const nextCursor = continuationCursors[end - 1] ?? null;
    const products = catalogue.slice(start, end).map(({ code, name }) => ({
      code,
      name,
      enabled: true,
      minimumAmount: null,
      maximumAmount: null,
      currency: null,
    }));

    return {
      success: true,
      data: { products, page: { hasMore: nextCursor !== null, nextCursor } },
      meta: { requestId },
    };
  }
}
