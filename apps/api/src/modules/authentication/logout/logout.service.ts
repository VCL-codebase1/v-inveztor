import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import { digestToken } from '../credentials';

@Injectable()
export class LogoutService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async logout(authorization: string | undefined, requestId: string) {
    const token = /^Bearer +([A-Za-z0-9_-]{43})$/i.exec(authorization ?? '')?.[1];
    if (!token) return 'unauthorized';
    return this.capacity.run(() =>
      this.database.revokeAccessSession(digestToken(token), requestId),
    );
  }
}
