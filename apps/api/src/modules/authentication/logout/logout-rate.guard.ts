import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AttemptLimit, connectionSource } from '../attempt-limits';

export const logoutAttemptsPerSource = 20;

@Injectable()
export class LogoutRateGuard implements CanActivate {
  private readonly attempts = new AttemptLimit(logoutAttemptsPerSource);

  canActivate(context: ExecutionContext): boolean {
    this.attempts.consume(connectionSource(context.switchToHttp().getRequest<Request>()));
    return true;
  }
}
