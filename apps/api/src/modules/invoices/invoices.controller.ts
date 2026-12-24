import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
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
import { isUUID } from 'class-validator';
import type { Request, Response } from 'express';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import { DatabaseService } from '../../database/database.service';

type InvoiceStatus = components['schemas']['Invoice']['status'];

const invoiceStatuses: InvoiceStatus[] = [
  'draft',
  'submitted',
  'under_review',
  'verified',
  'rejected',
  'listed',
  'partially_funded',
  'funded',
  'settled',
  'defaulted',
  'cancelled',
];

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

function parseBidOffset(value: unknown): number {
  const cursor = parseCursor(value);
  if (cursor === undefined) return 0;
  if (cursor.length > 22) throw new BadRequestException();
  const decoded = Buffer.from(cursor, 'base64url').toString('utf8');
  const offset = Number(decoded);
  if (
    !/^(0|[1-9][0-9]*)$/.test(decoded) ||
    !Number.isSafeInteger(offset) ||
    offset > Number.MAX_SAFE_INTEGER - 100 ||
    Buffer.from(decoded, 'utf8').toString('base64url') !== cursor
  )
    throw new BadRequestException();
  return offset;
}

function requireUuid(v: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v))
    throw new BadRequestException();
  return v;
}

function asObject(body: unknown) {
  if (typeof body !== 'object' || body === null || Array.isArray(body))
    throw new BadRequestException();
  return body as Record<string, unknown>;
}

function rejectUnknownFields(body: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(body).some((key) => !allowed.includes(key))) throw new BadRequestException();
}

function parseDate(v: unknown) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new BadRequestException();
  const parsed = new Date(`${v}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== v)
    throw new BadRequestException();
  return v;
}

function parseMoney(v: unknown) {
  if (typeof v !== 'string' || !/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/.test(v))
    throw new BadRequestException();
  return v;
}

function parseCurrency(v: unknown) {
  if (typeof v !== 'string' || !/^[A-Z]{3}$/.test(v)) throw new BadRequestException();
  return v;
}

function parseString(v: unknown, maxLength: number) {
  if (typeof v !== 'string' || v.length > maxLength) throw new BadRequestException();
  return v;
}

function parseCreateInvoice(body: unknown): components['schemas']['CreateInvoiceRequest'] {
  const b = asObject(body);
  rejectUnknownFields(b, [
    'organizationId',
    'invoiceNumber',
    'debtorName',
    'debtorOrganizationId',
    'issueDate',
    'dueDate',
    'faceValue',
    'currency',
    'description',
  ]);
  if (typeof b.organizationId !== 'string') throw new BadRequestException();
  requireUuid(b.organizationId);
  const issueDate = parseDate(b.issueDate);
  const dueDate = parseDate(b.dueDate);
  const faceValue = parseMoney(b.faceValue);
  if (dueDate < issueDate || Number(faceValue) <= 0) throw new UnprocessableEntityException();
  const input: components['schemas']['CreateInvoiceRequest'] = {
    organizationId: b.organizationId,
    invoiceNumber: parseString(b.invoiceNumber, 100),
    debtorName: parseString(b.debtorName, 200),
    issueDate,
    dueDate,
    faceValue,
    currency: parseCurrency(b.currency),
  };
  if (b.debtorOrganizationId !== undefined) {
    if (typeof b.debtorOrganizationId !== 'string') throw new BadRequestException();
    requireUuid(b.debtorOrganizationId);
    input.debtorOrganizationId = b.debtorOrganizationId;
  }
  if (b.description !== undefined) input.description = parseString(b.description, 2000);
  return input;
}

function parseUpdateInvoice(body: unknown): components['schemas']['UpdateInvoiceRequest'] {
  const b = asObject(body);
  rejectUnknownFields(b, ['debtorName', 'debtorOrganizationId', 'dueDate', 'description']);
  if (Object.keys(b).length === 0) throw new BadRequestException();
  const input: components['schemas']['UpdateInvoiceRequest'] = {};
  if (b.debtorName !== undefined) input.debtorName = parseString(b.debtorName, 2000);
  if (b.debtorOrganizationId !== undefined) {
    if (b.debtorOrganizationId !== null) {
      if (typeof b.debtorOrganizationId !== 'string') throw new BadRequestException();
      requireUuid(b.debtorOrganizationId);
    }
    input.debtorOrganizationId = b.debtorOrganizationId;
  }
  if (b.dueDate !== undefined) input.dueDate = parseDate(b.dueDate);
  if (b.description !== undefined) input.description = parseString(b.description, 2000);
  return input;
}

function parseStatus(v: unknown): InvoiceStatus | undefined {
  if (v === undefined) return undefined;
  if (typeof v !== 'string' || !invoiceStatuses.includes(v as InvoiceStatus))
    throw new BadRequestException();
  return v as InvoiceStatus;
}

function parseAttachDocument(body: unknown): components['schemas']['AttachDocumentRequest'] {
  const b = asObject(body);
  rejectUnknownFields(b, ['documentId', 'documentType']);
  if (typeof b.documentId !== 'string') throw new BadRequestException();
  requireUuid(b.documentId);
  const documentTypes: string[] = [
    'invoice',
    'purchase_order',
    'delivery_note',
    'contract',
    'other',
  ];
  if (typeof b.documentType !== 'string' || !documentTypes.includes(b.documentType))
    throw new BadRequestException();
  return {
    documentId: b.documentId,
    documentType: b.documentType as components['schemas']['AttachDocumentRequest']['documentType'],
  };
}

function parseBidRequest(body: unknown): components['schemas']['CreateBidRequest'] {
  const b = asObject(body);
  rejectUnknownFields(b, [
    'organizationId',
    'offeredAmount',
    'currency',
    'discountRate',
    'maturityDate',
    'message',
  ]);
  if (typeof b.organizationId !== 'string' || !isUUID(b.organizationId))
    throw new BadRequestException();
  if (typeof b.discountRate !== 'string' || !/^-?[0-9]+(?:\.[0-9]+)?$/.test(b.discountRate))
    throw new BadRequestException();
  const input: components['schemas']['CreateBidRequest'] = {
    organizationId: b.organizationId,
    offeredAmount: parseMoney(b.offeredAmount),
    currency: parseCurrency(b.currency),
    discountRate: b.discountRate,
  };
  if (b.maturityDate !== undefined) input.maturityDate = parseDate(b.maturityDate);
  if (b.message !== undefined) {
    if (typeof b.message !== 'string' || [...b.message].length > 1000)
      throw new BadRequestException();
    input.message = b.message;
  }
  return input;
}

type InvoiceResult =
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'unprocessable'
  | 'bad_cursor'
  | undefined;

function authResult<T extends InvoiceResult | object>(
  result: T | InvoiceResult,
  response: Response,
): Exclude<T, InvoiceResult> {
  if (result === undefined) throw new BadRequestException();
  if (result === 'unauthorized') {
    response.setHeader('WWW-Authenticate', 'Bearer');
    throw new UnauthorizedException();
  }
  if (result === 'forbidden') throw new ForbiddenException();
  if (result === 'not_found') throw new NotFoundException();
  if (result === 'conflict') throw new ConflictException();
  if (result === 'unprocessable') throw new UnprocessableEntityException();
  if (result === 'bad_cursor') throw new BadRequestException();
  return result as Exclude<T, InvoiceResult>;
}

@Controller('invoices')
@UseGuards(AccessSessionRateGuard)
export class InvoicesController {
  constructor(private readonly db: DatabaseService) {}

  private auth(request: Request, response: Response) {
    const token = request.get('Authorization');
    if (!token) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    return token;
  }

  @Post()
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!request.is('application/json')) throw new BadRequestException();
    const input = parseCreateInvoice(body);
    const result = authResult(
      await this.db.createInvoice(this.auth(request, response), input, requestId),
      response,
    );
    if (!('invoice' in result)) throw new BadRequestException();
    response.status(201);
    return {
      success: true,
      data: result.invoice,
      meta: { requestId },
    } satisfies components['schemas']['InvoiceResponse'];
  }

  @Get()
  async list(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Query('status') status: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    const result = authResult(
      await this.db.listInvoices(
        this.auth(request, response),
        parseCursor(cursor),
        parseLimit(limit),
        parseStatus(status),
      ),
      response,
    );
    if (!('invoices' in result)) throw new BadRequestException();
    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['InvoiceListResponse'];
  }

  @Get(':invoiceId')
  async get(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(invoiceId);
    const result = authResult(
      await this.db.getInvoice(this.auth(request, response), invoiceId),
      response,
    );
    if (!('invoice' in result)) throw new NotFoundException();
    return {
      success: true,
      data: result.invoice,
      meta: { requestId },
    } satisfies components['schemas']['InvoiceResponse'];
  }

  @Patch(':invoiceId')
  async update(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(invoiceId);
    if (!request.is('application/json')) throw new BadRequestException();
    const input = parseUpdateInvoice(body);
    const result = authResult(
      await this.db.updateInvoice(this.auth(request, response), invoiceId, input, requestId),
      response,
    );
    if (!('invoice' in result)) throw new BadRequestException();
    return {
      success: true,
      data: result.invoice,
      meta: { requestId },
    } satisfies components['schemas']['InvoiceResponse'];
  }

  @Post(':invoiceId/submit')
  async submit(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(invoiceId);
    const result = authResult(
      await this.db.submitInvoice(this.auth(request, response), invoiceId, requestId),
      response,
    );
    if (!('invoice' in result)) throw new BadRequestException();
    response.status(202);
    return {
      success: true,
      data: result.invoice,
      meta: { requestId },
    } satisfies components['schemas']['InvoiceResponse'];
  }

  @Get(':invoiceId/bids')
  async listBids(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    const authorization = this.auth(request, response);
    if (!isUUID(invoiceId)) throw new BadRequestException();
    const result = authResult(
      await this.db.listInvoiceBids(
        authorization,
        invoiceId,
        parseBidOffset(cursor),
        parseLimit(limit),
      ),
      response,
    );
    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['BidListResponse'];
  }

  @Post(':invoiceId/bids')
  async createBid(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    const authorization = this.auth(request, response);
    if (!isUUID(invoiceId) || !request.is('application/json')) throw new BadRequestException();
    const key = request.get('Idempotency-Key');
    if (
      !key ||
      key.length < 16 ||
      key.length > 128 ||
      request.headersDistinct['idempotency-key']?.length !== 1
    )
      throw new BadRequestException();
    const input = parseBidRequest(body);
    const result = authResult(
      await this.db.createInvoiceBid(authorization, invoiceId, input, key, requestId),
      response,
    );
    return {
      success: true,
      data: result.bid,
      meta: { requestId },
    } satisfies components['schemas']['BidResponse'];
  }

  @Post(':invoiceId/documents')
  async attachDocument(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(invoiceId);
    if (!request.is('application/json')) throw new BadRequestException();
    const input = parseAttachDocument(body);
    const result = authResult(
      await this.db.attachInvoiceDocument(
        this.auth(request, response),
        invoiceId,
        input,
        requestId,
      ),
      response,
    );
    if (!('document' in result)) throw new BadRequestException();
    response.status(201);
    return {
      success: true,
      data: result.document,
      meta: { requestId },
    } satisfies components['schemas']['DocumentReferenceResponse'];
  }

  @Get(':invoiceId/documents')
  async listDocuments(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('invoiceId') invoiceId: string,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(invoiceId);
    const result = authResult(
      await this.db.listInvoiceDocuments(
        this.auth(request, response),
        invoiceId,
        parseCursor(cursor),
        parseLimit(limit),
      ),
      response,
    );
    if (!('documents' in result)) throw new BadRequestException();
    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['DocumentReferenceListResponse'];
  }
}
