import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { API_ENV, type Environment } from '../../config/environment';
import { AttemptLimit, connectionSource } from './attempt-limits';

export const loginAttemptsPerSource = 20;

@Injectable()
export class LoginRateGuard implements CanActivate {
  private readonly attempts = new AttemptLimit(loginAttemptsPerSource);

  constructor(@Inject(API_ENV) private readonly config: Environment) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.config.NODE_ENV === 'production' && this.config.LOGIN_ENABLED !== 'true') {
      throw new ForbiddenException();
    }
    this.attempts.consume(connectionSource(context.switchToHttp().getRequest<Request>()));
    return true;
  }
}
