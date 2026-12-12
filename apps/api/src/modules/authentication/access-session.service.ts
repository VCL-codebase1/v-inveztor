import { Injectable } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../database/database.service';
import { AuthenticationCapacity } from './authentication-capacity.service';
import { accessTokenDigest } from './credentials';

@Injectable()
export class AccessSessionService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async findCurrentUser(authorization?: string) {
    const digest = accessTokenDigest(authorization);
    if (!digest) return undefined;
    return this.capacity.run(() => this.database.findAccessSessionUser(digest));
  }

  async updateCurrentUser(
    authorization: string | undefined,
    changes: components['schemas']['UpdateUserRequest'],
    requestId: string,
  ) {
    const digest = accessTokenDigest(authorization);
    if (!digest) return 'unauthorized';
    return this.capacity.run(() =>
      this.database.updateAccessSessionUser(digest, changes, requestId),
    );
  }
}
