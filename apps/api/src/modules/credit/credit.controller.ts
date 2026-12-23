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
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import type { Request, Response } from 'express';
import { AccessSessionRateGuard } from '../authentication/access-session-rate.guard';
import { DatabaseService } from '../../database/database.service';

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

function parseAssessment(body: unknown): components['schemas']['CreditAssessmentRequest'] {
  const b = asObject(body);
  const allowed = ['subjectType', 'subjectId', 'purpose', 'applicationId'];
  if (Object.keys(b).some((key) => !allowed.includes(key))) throw new BadRequestException();
  if (!['user', 'organization'].includes(b.subjectType as string)) throw new BadRequestException();
  if (typeof b.subjectId !== 'string') throw new BadRequestException();
  requireUuid(b.subjectId);
  if (
    ![
      'invoice_financing',
      'purchase_order_financing',
      'rent_financing',
      'salary_financing',
    ].includes(b.purpose as string)
  )
    throw new BadRequestException();
  const out: components['schemas']['CreditAssessmentRequest'] = {
    subjectType: b.subjectType as components['schemas']['CreditAssessmentRequest']['subjectType'],
    subjectId: b.subjectId,
    purpose: b.purpose as components['schemas']['CreditAssessmentRequest']['purpose'],
  };
  if ('applicationId' in b) {
    if (typeof b.applicationId !== 'string') throw new BadRequestException();
    requireUuid(b.applicationId);
    out.applicationId = b.applicationId;
  }
  return out;
}

function authResult<T>(
  result: T | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor' | undefined,
  res: Response,
): Exclude<T, 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor' | undefined> {
  if (result === undefined) throw new BadRequestException();
  if (result === 'unauthorized') {
    res.setHeader('WWW-Authenticate', 'Bearer');
    throw new UnauthorizedException();
  }
  if (result === 'forbidden') throw new ForbiddenException();
  if (result === 'not_found') throw new NotFoundException();
  if (result === 'conflict') throw new ConflictException();
  if (result === 'bad_cursor') throw new BadRequestException();
  return result as Exclude<
    T,
    'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor' | undefined
  >;
}

@Controller('credit-assessments')
@UseGuards(AccessSessionRateGuard)
export class CreditController {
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
    const input = parseAssessment(body);
    const result = authResult(
      await this.db.createCreditAssessment(this.auth(request, response), input, requestId),
      response,
    );
    if (!('assessment' in result)) throw new BadRequestException();
    response.status(202);
    return {
      success: true,
      data: result.assessment,
      meta: { requestId },
    } satisfies components['schemas']['CreditAssessmentResponse'];
  }

  @Get()
  async list(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    const result = authResult(
      await this.db.listCreditAssessments(
        this.auth(request, response),
        parseCursor(cursor),
        parseLimit(limit),
      ),
      response,
    );
    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['CreditAssessmentListResponse'];
  }

  @Get(':assessmentId')
  async get(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('assessmentId') assessmentId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(assessmentId);
    const result = authResult(
      await this.db.getCreditAssessment(this.auth(request, response), assessmentId),
      response,
    );
    if (!('assessment' in result)) throw new NotFoundException();
    return {
      success: true,
      data: result.assessment,
      meta: { requestId },
    } satisfies components['schemas']['CreditAssessmentResponse'];
  }
}
