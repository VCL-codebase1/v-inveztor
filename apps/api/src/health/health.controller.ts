import { Controller, Get, Req, ServiceUnavailableException } from '@nestjs/common';
import type { Request } from 'express';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../database/database.service';

@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  liveness(@Req() request: Request): components['schemas']['HealthResponse'] {
    return {
      success: true,
      data: { status: 'ok', timestamp: new Date().toISOString() },
      meta: { requestId: request.get('X-Request-Id')! },
    };
  }

  @Get('ready')
  async readiness(@Req() request: Request): Promise<components['schemas']['ReadinessResponse']> {
    try {
      await this.database.checkReadiness();
    } catch {
      throw new ServiceUnavailableException();
    }
    return {
      success: true,
      data: { status: 'ready', timestamp: new Date().toISOString() },
      meta: { requestId: request.get('X-Request-Id')! },
    };
  }
}
