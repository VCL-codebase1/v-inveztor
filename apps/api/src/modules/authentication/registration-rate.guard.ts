import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { API_ENV, type Environment } from '../../config/environment';

export const registrationWindowMs = 60_000;
export const registrationAttemptsPerSource = 12;
const maximumTrackedSources = 4096;

@Injectable()
export class RegistrationRateGuard implements CanActivate {
  private readonly attempts = new Map<string, number>();
  private windowEnds = performance.now() + registrationWindowMs;

  constructor(@Inject(API_ENV) private readonly config: Environment) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.config.NODE_ENV === 'production' && this.config.REGISTRATION_ENABLED !== 'true') {
      throw new ForbiddenException();
    }

    const request = context.switchToHttp().getRequest<Request>();
    const now = performance.now();
    if (now >= this.windowEnds) {
      this.attempts.clear();
      this.windowEnds = now + registrationWindowMs;
    }

    const source = request.ip ?? request.socket.remoteAddress ?? 'unknown';
    const attempts = this.attempts.get(source);
    if (
      (attempts ?? 0) >= registrationAttemptsPerSource ||
      (attempts === undefined && this.attempts.size >= maximumTrackedSources)
    ) {
      throw new HttpException('Too many registration attempts', HttpStatus.TOO_MANY_REQUESTS);
    }

    this.attempts.set(source, (attempts ?? 0) + 1);
    return true;
  }
}
