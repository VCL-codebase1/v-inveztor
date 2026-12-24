import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../database/database.service';
import { AuthenticationCapacity } from './authentication-capacity.service';
import { hashPassword, issueSession } from './credentials';
import type { RegisterDto } from './register.dto';

@Injectable()
export class RegistrationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async register(
    payload: RegisterDto,
    requestId: string,
  ): Promise<components['schemas']['AuthSessionResponse']> {
    return this.capacity.run(async () => {
      const passwordHash = await hashPassword(payload.password);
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
      const session = issueSession(user.id, now);
      const created = await this.database.createRegisteredAccount({
        user,
        passwordHash,
        session: { ...session.record, last_seen_at: now, user_agent: null, ip_address: null },
        requestId,
      });
      if (!created) throw new ConflictException();

      return {
        success: true,
        data: { ...session.credentials, user },
        meta: { requestId },
      };
    });
  }
}
