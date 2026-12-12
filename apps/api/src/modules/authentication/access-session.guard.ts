import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import type { Request, Response } from 'express';
import { AccessSessionService } from './access-session.service';

export const authenticatedUser = Symbol('authenticatedUser');
export type AuthenticatedRequest = Request & {
  [authenticatedUser]: components['schemas']['User'];
};

@Injectable()
export class AccessSessionGuard implements CanActivate {
  constructor(private readonly sessions: AccessSessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const current = await this.sessions.findCurrentUser(request.get('Authorization'));
    if (!current) {
      http.getResponse<Response>().setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException();
    }
    if (current === 'forbidden') throw new ForbiddenException();

    request[authenticatedUser] = current;
    return true;
  }
}
