import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { API_ENV, type Environment } from '../../../config/environment';
import { AttemptLimit, connectionSource } from '../attempt-limits';

export const passwordResetRequestsPerSource = 12;

@Injectable()
export class PasswordResetRequestRateGuard implements CanActivate {
  private readonly attempts = new AttemptLimit(passwordResetRequestsPerSource);

  constructor(@Inject(API_ENV) private readonly config: Environment) {}

  canActivate(context: ExecutionContext): boolean {
    if (
      this.config.NODE_ENV === 'production' &&
      this.config.PASSWORD_RESET_REQUEST_ENABLED !== 'true'
    ) {
      throw new ForbiddenException();
    }
    this.attempts.consume(connectionSource(context.switchToHttp().getRequest<Request>()));
    return true;
  }
}
