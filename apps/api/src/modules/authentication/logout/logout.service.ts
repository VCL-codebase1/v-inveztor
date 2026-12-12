import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import { accessTokenDigest } from '../credentials';

@Injectable()
export class LogoutService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async logout(authorization: string | undefined, requestId: string) {
    const digest = accessTokenDigest(authorization);
    if (!digest) return 'unauthorized';
    return this.capacity.run(() => this.database.revokeAccessSession(digest, requestId));
  }
}
