import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Headers,
  NotFoundException,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { isUUID } from 'class-validator';
import type { Request, Response } from 'express';
import { DatabaseService } from '../../database/database.service';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';

type CreateApplication = components['schemas']['CreateFinancingApplicationRequest'];

const products = {
  invoice_discounting: true,
  invoice_factoring: true,
  purchase_order_financing: true,
  rent_financing: true,
  salary_financing: true,
} satisfies Record<CreateApplication['productType'], true>;

const requestFields = new Set([
  'organizationId',
  'productType',
  'sourceResourceId',
  'requestedAmount',
  'currency',
  'purpose',
  'tenorDays',
  'metadata',
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseApplication(body: unknown): CreateApplication {
  if (!isObject(body) || Object.keys(body).some((field) => !requestFields.has(field))) {
    throw new BadRequestException();
  }

  const {
    organizationId,
    productType,
    sourceResourceId,
    requestedAmount,
    currency,
    purpose,
    tenorDays,
    metadata,
  } = body;
  if (
    typeof organizationId !== 'string' ||
    !isUUID(organizationId) ||
    typeof productType !== 'string' ||
    !Object.hasOwn(products, productType) ||
    (sourceResourceId !== undefined &&
      (typeof sourceResourceId !== 'string' || !isUUID(sourceResourceId))) ||
    typeof requestedAmount !== 'string' ||
    !/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/.test(requestedAmount) ||
    typeof currency !== 'string' ||
    !/^[A-Z]{3}$/.test(currency) ||
    typeof purpose !== 'string' ||
    [...purpose].length > 2000 ||
    (tenorDays !== undefined &&
      (typeof tenorDays !== 'number' ||
        !Number.isInteger(tenorDays) ||
        tenorDays < 1 ||
        tenorDays > 3650)) ||
    (metadata !== undefined && !isObject(metadata))
  ) {
    throw new BadRequestException();
  }

  return {
    organizationId,
    productType: productType as CreateApplication['productType'],
    sourceResourceId,
    requestedAmount,
    currency,
    purpose,
    tenorDays,
    metadata,
  };
}

@Controller('financing-applications')
@UseGuards(AccessSessionRateGuard)
export class FinancingApplicationsController {
  constructor(private readonly db: DatabaseService) {}

  @Post()
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingApplicationResponse']> {
    const authorization = request.get('Authorization');
    if (!authorization) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    if (!request.is('application/json')) throw new BadRequestException();

    const result = await this.db.createFinancingApplication(
      authorization,
      parseApplication(body),
      requestId,
    );
    if (result === 'unauthorized') {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'not_found') throw new NotFoundException();
    if (result === 'conflict') throw new ConflictException();
    if (result === 'unprocessable') throw new UnprocessableEntityException();
    return { success: true, data: result, meta: { requestId } };
  }
}
