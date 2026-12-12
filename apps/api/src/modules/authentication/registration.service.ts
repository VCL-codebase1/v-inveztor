import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { ConflictException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Algorithm, hash } from '@node-rs/argon2';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../database/database.service';
import type { RegisterDto } from './register.dto';

const accessLifetimeSeconds = 10 * 60;
const refreshLifetimeSeconds = 7 * 24 * 60 * 60;
const maximumConcurrentRegistrations = 4;

function issueToken() {
  const value = randomBytes(32).toString('base64url');
  return { value, digest: createHash('sha256').update(value).digest('hex') };
}

@Injectable()
export class RegistrationService {
  private activeRegistrations = 0;

  constructor(private readonly database: DatabaseService) {}

  async register(
    payload: RegisterDto,
    requestId: string,
  ): Promise<components['schemas']['AuthSessionResponse']> {
    if (this.activeRegistrations >= maximumConcurrentRegistrations) {
      throw new HttpException('Registration capacity reached', HttpStatus.TOO_MANY_REQUESTS);
    }

    this.activeRegistrations++;
    try {
      const passwordHash = await hash(payload.password, {
        algorithm: Algorithm.Argon2id,
        memoryCost: 19_456,
        timeCost: 2,
        parallelism: 1,
      });
      const access = issueToken();
      const refresh = issueToken();
      const now = new Date();
      const user: components['schemas']['User'] = {
        id: randomUUID(),
        email: payload.email.toLowerCase(),
        phoneNumber: payload.phoneNumber ?? null,
        firstName: payload.firstName,
        lastName: payload.lastName,
        status: 'pending_verification',
        emailVerified: false,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      const created = await this.database.createRegisteredAccount({
        user,
        passwordHash,
        sessionId: randomUUID(),
        accessDigest: access.digest,
        refreshDigest: refresh.digest,
        accessExpiresAt: new Date(now.getTime() + accessLifetimeSeconds * 1000),
        refreshExpiresAt: new Date(now.getTime() + refreshLifetimeSeconds * 1000),
        requestId,
      });
      if (!created) throw new ConflictException();

      return {
        success: true,
        data: {
          accessToken: access.value,
          refreshToken: refresh.value,
          tokenType: 'Bearer',
          expiresIn: accessLifetimeSeconds,
          user,
        },
        meta: { requestId },
      };
    } finally {
      this.activeRegistrations--;
    }
  }
}
