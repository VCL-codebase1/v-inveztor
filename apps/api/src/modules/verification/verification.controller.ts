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
  UnprocessableEntityException,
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

function parseSubmission(body: unknown): components['schemas']['VerificationSubmissionRequest'] {
  const b = asObject(body);
  const allowed = ['subjectType', 'subjectId', 'verificationType', 'documentIds', 'notes'];
  if (Object.keys(b).some((key) => !allowed.includes(key))) throw new BadRequestException();
  if (!['user', 'organization'].includes(b.subjectType as string)) throw new BadRequestException();
  if (typeof b.subjectId !== 'string') throw new BadRequestException();
  requireUuid(b.subjectId);
  if (!['identity', 'business', 'address', 'bank_account'].includes(b.verificationType as string))
    throw new BadRequestException();
  if (!Array.isArray(b.documentIds) || b.documentIds.length === 0) throw new BadRequestException();
  for (const documentId of b.documentIds) {
    if (typeof documentId !== 'string') throw new BadRequestException();
    requireUuid(documentId);
  }
  const out: components['schemas']['VerificationSubmissionRequest'] = {
    subjectType:
      b.subjectType as components['schemas']['VerificationSubmissionRequest']['subjectType'],
    subjectId: b.subjectId,
    verificationType:
      b.verificationType as components['schemas']['VerificationSubmissionRequest']['verificationType'],
    documentIds: b.documentIds as string[],
  };
  if ('notes' in b) {
    if (typeof b.notes !== 'string' || b.notes.length > 2000) throw new BadRequestException();
    out.notes = b.notes;
  }
  return out;
}

function parseUploadIntent(body: unknown): components['schemas']['DocumentUploadIntentRequest'] {
  const b = asObject(body);
  const allowed = ['fileName', 'contentType', 'sizeBytes', 'purpose'];
  if (Object.keys(b).some((key) => !allowed.includes(key))) throw new BadRequestException();
  if (typeof b.fileName !== 'string' || b.fileName.length > 255) throw new BadRequestException();
  if (typeof b.contentType !== 'string') throw new BadRequestException();
  if (!Number.isInteger(b.sizeBytes) || (b.sizeBytes as number) < 1)
    throw new BadRequestException();
  if (!['kyc', 'invoice', 'purchase_order', 'supporting_document'].includes(b.purpose as string))
    throw new BadRequestException();
  return {
    fileName: b.fileName,
    contentType: b.contentType,
    sizeBytes: b.sizeBytes as number,
    purpose: b.purpose as components['schemas']['DocumentUploadIntentRequest']['purpose'],
  };
}

function authResult<T>(
  result:
    | T
    | 'unauthorized'
    | 'forbidden'
    | 'not_found'
    | 'conflict'
    | 'unprocessable'
    | 'bad_cursor'
    | undefined,
  res: Response,
): Exclude<
  T,
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'unprocessable'
  | 'bad_cursor'
  | undefined
> {
  if (result === undefined) throw new BadRequestException();
  if (result === 'unauthorized') {
    res.setHeader('WWW-Authenticate', 'Bearer');
    throw new UnauthorizedException();
  }
  if (result === 'forbidden') throw new ForbiddenException();
  if (result === 'not_found') throw new NotFoundException();
  if (result === 'conflict') throw new ConflictException();
  if (result === 'unprocessable') throw new UnprocessableEntityException();
  if (result === 'bad_cursor') throw new BadRequestException();
  return result as Exclude<
    T,
    | 'unauthorized'
    | 'forbidden'
    | 'not_found'
    | 'conflict'
    | 'unprocessable'
    | 'bad_cursor'
    | undefined
  >;
}

@Controller('verification')
@UseGuards(AccessSessionRateGuard)
export class VerificationController {
  constructor(private readonly db: DatabaseService) {}

  private auth(request: Request, response: Response) {
    const token = request.get('Authorization');
    if (!token) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    return token;
  }

  @Post('submissions')
  async submit(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!request.is('application/json')) throw new BadRequestException();
    const input = parseSubmission(body);
    const result = authResult(
      await this.db.submitVerification(this.auth(request, response), input, requestId),
      response,
    );
    if (!('submission' in result)) throw new BadRequestException();
    response.status(202);
    return {
      success: true,
      data: result.submission,
      meta: { requestId },
    } satisfies components['schemas']['VerificationSubmissionResponse'];
  }

  @Get('submissions')
  async list(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    const result = authResult(
      await this.db.listVerificationSubmissions(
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
    } satisfies components['schemas']['VerificationSubmissionListResponse'];
  }

  @Get('submissions/:submissionId')
  async get(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('submissionId') submissionId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(submissionId);
    const result = authResult(
      await this.db.getVerificationSubmission(this.auth(request, response), submissionId),
      response,
    );
    if (!('submission' in result)) throw new NotFoundException();
    return {
      success: true,
      data: result.submission,
      meta: { requestId },
    } satisfies components['schemas']['VerificationSubmissionResponse'];
  }

  @Post('document-upload-intents')
  async createUploadIntent(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!request.is('application/json')) throw new BadRequestException();
    const input = parseUploadIntent(body);
    const result = authResult(
      await this.db.createDocumentUploadIntent(this.auth(request, response), input, requestId),
      response,
    );
    if (!('intent' in result)) throw new BadRequestException();
    response.status(201);
    return {
      success: true,
      data: result.intent,
      meta: { requestId },
    } satisfies components['schemas']['DocumentUploadIntentResponse'];
  }
}
