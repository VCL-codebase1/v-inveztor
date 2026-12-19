import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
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
import {
  AccessSessionGuard,
  authenticatedUser,
  type AuthenticatedRequest,
} from '../authentication/access-session.guard';

type CreatePurchaseOrderRequest = components['schemas']['CreatePurchaseOrderRequest'];
type UpdatePurchaseOrderRequest = components['schemas']['UpdatePurchaseOrderRequest'];
type PurchaseOrderMutationError =
  'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'unprocessable';

type PurchaseOrderStatus = components['schemas']['PurchaseOrder']['status'];

const statuses = {
  draft: true,
  submitted: true,
  under_review: true,
  approved: true,
  rejected: true,
  funding: true,
  funded: true,
  completed: true,
  cancelled: true,
} satisfies Record<PurchaseOrderStatus, true>;

function parseListQuery(query: Record<string, unknown>) {
  if (Object.keys(query).some((key) => key !== 'status' && key !== 'cursor' && key !== 'limit')) {
    throw new BadRequestException();
  }
  const { status, cursor, limit } = query;
  if (status !== undefined && (typeof status !== 'string' || !Object.hasOwn(statuses, status))) {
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
    status: status as PurchaseOrderStatus | undefined,
    cursor,
    limit: limit === undefined ? 20 : Number(limit),
  };
}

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

function parsePurchaseOrderPatch(body: unknown): UpdatePurchaseOrderRequest {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException();
  }
  const patch = body as Record<string, unknown>;
  const keys = Object.keys(patch);
  if (
    keys.length === 0 ||
    keys.some(
      (key) => !['supplierName', 'buyerName', 'expectedDeliveryDate', 'description'].includes(key),
    )
  ) {
    throw new BadRequestException();
  }

  const { supplierName, buyerName, expectedDeliveryDate, description } = patch;
  if (
    (supplierName !== undefined && typeof supplierName !== 'string') ||
    (buyerName !== undefined && typeof buyerName !== 'string') ||
    (description !== undefined && typeof description !== 'string')
  ) {
    throw new BadRequestException();
  }
  return {
    supplierName,
    buyerName,
    expectedDeliveryDate:
      expectedDeliveryDate === undefined ? undefined : parseDate(expectedDeliveryDate),
    description,
  };
}

type AttachDocumentRequest = components['schemas']['AttachDocumentRequest'];
const attachmentTypes = {
  invoice: true,
  purchase_order: true,
  delivery_note: true,
  contract: true,
  other: true,
} satisfies Record<AttachDocumentRequest['documentType'], true>;

function parseAttachment(body: unknown): AttachDocumentRequest {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException();
  }
  const { documentId, documentType } = body as Record<string, unknown>;
  if (
    Object.keys(body).some((field) => field !== 'documentId' && field !== 'documentType') ||
    typeof documentId !== 'string' ||
    !isUUID(documentId) ||
    typeof documentType !== 'string' ||
    !Object.hasOwn(attachmentTypes, documentType)
  ) {
    throw new BadRequestException();
  }
  return { documentId, documentType: documentType as AttachDocumentRequest['documentType'] };
}

@Controller('purchase-orders')
@UseGuards(AccessSessionRateGuard)
export class PurchaseOrdersController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  @UseGuards(AccessSessionGuard)
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: Record<string, unknown>,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['PurchaseOrderListResponse']> {
    const result = await this.db.listPurchaseOrders(
      request[authenticatedUser].id,
      parseListQuery(query),
    );
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'bad_cursor') throw new BadRequestException();
    return { success: true, data: result, meta: { requestId } };
  }

  @Get(':purchaseOrderId')
  @UseGuards(AccessSessionGuard)
  async get(
    @Req() request: AuthenticatedRequest,
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['PurchaseOrderResponse']> {
    if (!isUUID(purchaseOrderId)) throw new BadRequestException();
    const result = await this.db.getPurchaseOrder(request[authenticatedUser].id, purchaseOrderId);
    if (result === 'not_found') throw new NotFoundException();
    if (result === 'forbidden') throw new ForbiddenException();
    return { success: true, data: result, meta: { requestId } };
  }

  @Patch(':purchaseOrderId')
  async update(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['PurchaseOrderResponse']> {
    const authorization = this.requireAuthorization(request, response);
    if (!isUUID(purchaseOrderId) || !request.is('application/json')) {
      throw new BadRequestException();
    }
    const result = await this.db.updatePurchaseOrder(
      authorization,
      purchaseOrderId,
      parsePurchaseOrderPatch(body),
      requestId,
    );
    return this.mutationResponse(result, response, requestId);
  }

  @Post(':purchaseOrderId/documents')
  async attachDocument(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['DocumentReferenceResponse']> {
    const authorization = this.requireAuthorization(request, response);
    if (!isUUID(purchaseOrderId) || !request.is('application/json')) {
      throw new BadRequestException();
    }
    const result = await this.db.attachPurchaseOrderDocument(
      authorization,
      purchaseOrderId,
      parseAttachment(body),
      requestId,
    );
    return this.mutationResponse(result, response, requestId);
  }

  @Post(':purchaseOrderId/submit')
  @HttpCode(202)
  async submit(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['PurchaseOrderResponse']> {
    const authorization = this.requireAuthorization(request, response);
    if (
      !isUUID(purchaseOrderId) ||
      !/^0+$/.test(request.get('Content-Length') ?? '0') ||
      request.get('Transfer-Encoding')
    ) {
      throw new BadRequestException();
    }

    const result = await this.db.submitPurchaseOrder(authorization, purchaseOrderId, requestId);
    return this.mutationResponse(result, response, requestId);
  }

  @Post()
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    const authorization = this.requireAuthorization(request, response);
    if (!request.is('application/json')) throw new BadRequestException();

    const result = await this.db.createPurchaseOrder(
      authorization,
      parsePurchaseOrder(body),
      requestId,
    );
    return this.mutationResponse(result, response, requestId);
  }

  private requireAuthorization(request: Request, response: Response) {
    const authorization = request.get('Authorization');
    if (!authorization) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    return authorization;
  }

  private mutationResponse<T extends object>(
    result: T | PurchaseOrderMutationError,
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
    if (result === 'unprocessable') throw new UnprocessableEntityException();

    return {
      success: true,
      data: result,
      meta: { requestId },
    } as const;
  }
}
