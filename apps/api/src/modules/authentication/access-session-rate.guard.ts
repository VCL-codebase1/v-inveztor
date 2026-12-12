import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AttemptLimit, connectionSource } from './attempt-limits';

export const accessSessionAttemptsPerSource = 60;

@Injectable()
export class AccessSessionRateGuard implements CanActivate {
  private readonly attempts = new AttemptLimit(accessSessionAttemptsPerSource);

  canActivate(context: ExecutionContext): boolean {
    this.attempts.consume(connectionSource(context.switchToHttp().getRequest<Request>()));
    return true;
  }
}
