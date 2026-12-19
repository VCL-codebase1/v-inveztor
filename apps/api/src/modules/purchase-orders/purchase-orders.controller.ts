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
import { isISO8601, isUUID } from 'class-validator';
import type { Request, Response } from 'express';
import { DatabaseService } from '../../database/database.service';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';

type CreatePurchaseOrderRequest = components['schemas']['CreatePurchaseOrderRequest'];

const fields = new Set([
  'organizationId',
  'purchaseOrderNumber',
  'supplierName',
  'buyerName',
  'issueDate',
  'expectedDeliveryDate',
  'orderValue',
  'currency',
  'description',
]);

function parseDate(value: unknown) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000-') ||
    !isISO8601(value, { strict: true })
  ) {
    throw new BadRequestException();
  }
  return value;
}

function parsePurchaseOrder(body: unknown): CreatePurchaseOrderRequest {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException();
  }
  if (Object.keys(body).some((field) => !fields.has(field))) throw new BadRequestException();

  const {
    organizationId,
    purchaseOrderNumber,
    supplierName,
    buyerName,
    issueDate,
    expectedDeliveryDate,
    orderValue,
    currency,
    description,
  } = body as Record<string, unknown>;
  if (
    typeof organizationId !== 'string' ||
    !isUUID(organizationId) ||
    typeof purchaseOrderNumber !== 'string' ||
    typeof supplierName !== 'string' ||
    typeof buyerName !== 'string' ||
    typeof orderValue !== 'string' ||
    !/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/.test(orderValue) ||
    typeof currency !== 'string' ||
    !/^[A-Z]{3}$/.test(currency) ||
    (description !== undefined && typeof description !== 'string')
  ) {
    throw new BadRequestException();
  }

  return {
    organizationId,
    purchaseOrderNumber,
    supplierName,
    buyerName,
    issueDate: parseDate(issueDate),
    expectedDeliveryDate:
      expectedDeliveryDate === undefined ? undefined : parseDate(expectedDeliveryDate),
    orderValue,
    currency,
    description,
  };
}

@Controller('purchase-orders')
@UseGuards(AccessSessionRateGuard)
export class PurchaseOrdersController {
  constructor(private readonly db: DatabaseService) {}

  @Post()
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    const authorization = request.get('Authorization');
    if (!authorization) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    if (!request.is('application/json')) throw new BadRequestException();

    const result = await this.db.createPurchaseOrder(
      authorization,
      parsePurchaseOrder(body),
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

    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['PurchaseOrderResponse'];
  }
}
