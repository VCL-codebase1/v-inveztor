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
import { DatabaseService } from '../../database/database.service';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import {
  AccessSessionGuard,
  authenticatedUser,
  type AuthenticatedRequest,
} from '../authentication/access-session.guard';

type CreateApplication = components['schemas']['CreateFinancingApplicationRequest'];
type Application = components['schemas']['FinancingApplication'];
type MutationError = 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'unprocessable';

type ApplicationStatus = components['schemas']['FinancingApplication']['status'];

const statuses = {
  draft: true,
  submitted: true,
  under_review: true,
  more_information_required: true,
  approved: true,
  rejected: true,
  withdrawn: true,
  funding: true,
  funded: true,
  repayment: true,
  completed: true,
  defaulted: true,
} satisfies Record<ApplicationStatus, true>;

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
    status: status as ApplicationStatus | undefined,
    cursor,
    limit: limit === undefined ? 20 : Number(limit),
  };
}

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

  @Get()
  @UseGuards(AccessSessionGuard)
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: Record<string, unknown>,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingApplicationListResponse']> {
    const result = await this.db.listFinancingApplications(
      request[authenticatedUser].id,
      parseListQuery(query),
    );
    if (result === 'forbidden') throw new ForbiddenException();
    if (result === 'bad_cursor') throw new BadRequestException();
    return { success: true, data: result, meta: { requestId } };
  }

  @Get(':applicationId')
  @UseGuards(AccessSessionGuard)
  async get(
    @Req() request: AuthenticatedRequest,
    @Param('applicationId') applicationId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingApplicationResponse']> {
    if (!isUUID(applicationId)) throw new BadRequestException();
    const result = await this.db.getFinancingApplication(
      request[authenticatedUser].id,
      applicationId,
    );
    if (result === 'not_found') throw new NotFoundException();
    if (result === 'forbidden') throw new ForbiddenException();
    return { success: true, data: result, meta: { requestId } };
  }

  @Post()
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingApplicationResponse']> {
    const authorization = this.requireAuthorization(request, response);
    if (!request.is('application/json')) throw new BadRequestException();

    const result = await this.db.createFinancingApplication(
      authorization,
      parseApplication(body),
      requestId,
    );
    return this.mutationResponse(result, response, requestId);
  }

  @Post(':applicationId/submit')
  @HttpCode(202)
  async submit(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('applicationId') applicationId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingApplicationResponse']> {
    const authorization = this.requireAuthorization(request, response);
    this.validateBodylessAction(request, applicationId);

    const result = await this.db.submitFinancingApplication(
      authorization,
      applicationId,
      requestId,
    );
    return this.mutationResponse(result, response, requestId);
  }

  @Post(':applicationId/withdraw')
  @HttpCode(200)
  async withdraw(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('applicationId') applicationId: string,
    @Headers('x-request-id') requestId: string,
  ): Promise<components['schemas']['FinancingApplicationResponse']> {
    const authorization = this.requireAuthorization(request, response);
    this.validateBodylessAction(request, applicationId);

    const result = await this.db.withdrawFinancingApplication(
      authorization,
      applicationId,
      requestId,
    );
    return this.mutationResponse(result, response, requestId);
  }

  private validateBodylessAction(request: Request, applicationId: string) {
    if (
      !isUUID(applicationId) ||
      !/^0+$/.test(request.get('Content-Length') ?? '0') ||
      request.get('Transfer-Encoding')
    ) {
      throw new BadRequestException();
    }
  }

  private requireAuthorization(request: Request, response: Response) {
    const authorization = request.get('Authorization');
    if (!authorization) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    return authorization;
  }

  private mutationResponse(
    result: Application | MutationError,
    response: Response,
    requestId: string,
  ): components['schemas']['FinancingApplicationResponse'] {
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
