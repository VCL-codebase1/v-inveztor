import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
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
function parseCreateOrg(body: unknown): components['schemas']['CreateOrganizationRequest'] {
  const b = asObject(body);
  const allowed = ['legalName', 'tradingName', 'type', 'registrationNumber'];
  for (const k of Object.keys(b)) if (!allowed.includes(k)) throw new BadRequestException();
  const legalName = b.legalName;
  const type = b.type;
  if (typeof legalName !== 'string' || legalName.length < 2 || legalName.length > 200)
    throw new BadRequestException();
  if (!['vendor', 'investor', 'corporate', 'other'].includes(type as string))
    throw new BadRequestException();
  const out: components['schemas']['CreateOrganizationRequest'] = {
    legalName,
    type: type as components['schemas']['CreateOrganizationRequest']['type'],
  };
  if ('tradingName' in b) {
    if (typeof b.tradingName !== 'string' || b.tradingName.length > 200)
      throw new BadRequestException();
    out.tradingName = b.tradingName;
  }
  if ('registrationNumber' in b) {
    if (typeof b.registrationNumber !== 'string' || b.registrationNumber.length > 100)
      throw new BadRequestException();
    out.registrationNumber = b.registrationNumber;
  }
  return out;
}
function parseUpdateOrg(body: unknown): components['schemas']['UpdateOrganizationRequest'] {
  const b = asObject(body);
  const allowed = ['legalName', 'tradingName', 'registrationNumber'];
  const keys = Object.keys(b);
  if (keys.length === 0 || keys.some((k) => !allowed.includes(k))) throw new BadRequestException();
  const out: components['schemas']['UpdateOrganizationRequest'] = {};
  if ('legalName' in b) {
    if (typeof b.legalName !== 'string' || b.legalName.length < 2 || b.legalName.length > 200)
      throw new BadRequestException();
    out.legalName = b.legalName;
  }
  if ('tradingName' in b) {
    if (b.tradingName !== null && typeof b.tradingName !== 'string')
      throw new BadRequestException();
    out.tradingName = b.tradingName as string | null;
  }
  if ('registrationNumber' in b) {
    if (b.registrationNumber !== null && typeof b.registrationNumber !== 'string')
      throw new BadRequestException();
    out.registrationNumber = b.registrationNumber as string | null;
  }
  return out;
}
function isValidEmail(value: string): boolean {
  if (
    value.length === 0 ||
    value.length > 320 ||
    value.includes(' ') ||
    value.includes('\n') ||
    value.includes('\r') ||
    value.includes('\t')
  )
    return false;
  const at = value.indexOf('@');
  if (at <= 0 || at !== value.lastIndexOf('@') || at === value.length - 1) return false;
  const domain = value.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}

function parseInvite(body: unknown): components['schemas']['InviteMemberRequest'] {
  const b = asObject(body);
  const allowed = ['email', 'role'];
  if (Object.keys(b).some((k) => !allowed.includes(k))) throw new BadRequestException();
  if (typeof b.email !== 'string' || !isValidEmail(b.email)) throw new BadRequestException();
  if (!['admin', 'finance', 'member', 'viewer'].includes(b.role as string))
    throw new BadRequestException();
  return { email: b.email, role: b.role as components['schemas']['InviteMemberRequest']['role'] };
}
function parseUpdateMember(body: unknown): components['schemas']['UpdateMemberRoleRequest'] {
  const b = asObject(body);
  if (Object.keys(b).length !== 1 || !('role' in b)) throw new BadRequestException();
  if (!['admin', 'finance', 'member', 'viewer'].includes(b.role as string))
    throw new BadRequestException();
  return { role: b.role as components['schemas']['UpdateMemberRoleRequest']['role'] };
}
function authResult<T>(
  result: T | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor',
  res: Response,
): Exclude<T, 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor'> {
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
    'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'bad_cursor'
  >;
}

@Controller('organizations')
@UseGuards(AccessSessionRateGuard)
export class OrganizationsController {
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
    const input = parseCreateOrg(body);
    const result = authResult(
      await this.db.createOrganization(this.auth(request, response), input, requestId),
      response,
    );
    if (!('organization' in result)) throw new BadRequestException();
    response.status(201);
    return {
      success: true,
      data: result.organization,
      meta: { requestId },
    } satisfies components['schemas']['OrganizationResponse'];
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
      await this.db.listOrganizations(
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
    } satisfies components['schemas']['OrganizationListResponse'];
  }

  @Get(':organizationId')
  async get(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('organizationId') organizationId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(organizationId);
    const result = authResult(
      await this.db.getOrganization(this.auth(request, response), organizationId),
      response,
    );
    if (result == null || !('organization' in result)) throw new NotFoundException();
    return {
      success: true,
      data: result.organization,
      meta: { requestId },
    } satisfies components['schemas']['OrganizationResponse'];
  }

  @Patch(':organizationId')
  async update(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('organizationId') organizationId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!request.is('application/json')) throw new BadRequestException();
    requireUuid(organizationId);
    const input = parseUpdateOrg(body);
    const result = authResult(
      await this.db.updateOrganization(
        this.auth(request, response),
        organizationId,
        input,
        requestId,
      ),
      response,
    );
    if (result == null || !('organization' in result)) throw new NotFoundException();
    return {
      success: true,
      data: result.organization,
      meta: { requestId },
    } satisfies components['schemas']['OrganizationResponse'];
  }

  @Get(':organizationId/members')
  async listMembers(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('organizationId') organizationId: string,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(organizationId);
    const result = authResult(
      await this.db.listOrganizationMembers(
        this.auth(request, response),
        organizationId,
        parseCursor(cursor),
        parseLimit(limit),
      ),
      response,
    );
    if (result == null || !('members' in result)) throw new BadRequestException();
    return {
      success: true,
      data: result,
      meta: { requestId },
    } satisfies components['schemas']['OrganizationMemberListResponse'];
  }

  @Post(':organizationId/members/invitations')
  async invite(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('organizationId') organizationId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!request.is('application/json')) throw new BadRequestException();
    requireUuid(organizationId);
    const input = parseInvite(body);
    const result = authResult(
      await this.db.inviteOrganizationMember(
        this.auth(request, response),
        organizationId,
        input,
        requestId,
      ),
      response,
    );
    if (result == null || !('invitation' in result)) throw new BadRequestException();
    response.status(201);
    return {
      success: true,
      data: result.invitation,
      meta: { requestId },
    } satisfies components['schemas']['InvitationResponse'];
  }

  @Patch(':organizationId/members/:memberId')
  async updateMember(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('organizationId') organizationId: string,
    @Param('memberId') memberId: string,
    @Body() body: unknown,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!request.is('application/json')) throw new BadRequestException();
    requireUuid(organizationId);
    requireUuid(memberId);
    const input = parseUpdateMember(body);
    const result = authResult(
      await this.db.updateOrganizationMember(
        this.auth(request, response),
        organizationId,
        memberId,
        input.role,
        requestId,
      ),
      response,
    );
    if (result == null || !('member' in result)) throw new NotFoundException();
    return {
      success: true,
      data: result.member,
      meta: { requestId },
    } satisfies components['schemas']['OrganizationMemberResponse'];
  }

  @Delete(':organizationId/members/:memberId')
  async removeMember(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('organizationId') organizationId: string,
    @Param('memberId') memberId: string,
    @Headers('x-request-id') requestId: string,
  ) {
    requireUuid(organizationId);
    requireUuid(memberId);
    authResult(
      await this.db.removeOrganizationMember(
        this.auth(request, response),
        organizationId,
        memberId,
        requestId,
      ),
      response,
    );
    response.status(204);
  }
}
