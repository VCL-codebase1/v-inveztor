import { createHash, randomBytes } from 'node:crypto';
import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { verify } from '@node-rs/argon2';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../database/database.service';
import { AttemptLimit } from './attempt-limits';
import { AuthenticationCapacity } from './authentication-capacity.service';
import { hashPassword, issueSession } from './credentials';
import type { LoginDto } from './login.dto';

export const loginAttemptsPerIdentifier = 8;

@Injectable()
export class LoginService implements OnModuleInit {
  private readonly attempts = new AttemptLimit(loginAttemptsPerIdentifier);
  private missingAccountHash!: string;

  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async onModuleInit(): Promise<void> {
    this.missingAccountHash = await hashPassword(randomBytes(32));
  }

  async login(
    payload: LoginDto,
    requestId: string,
  ): Promise<components['schemas']['AuthSessionResponse']> {
    const email = payload.identifier.toLowerCase();
    this.attempts.consume(createHash('sha256').update(email).digest('hex'));

    return this.capacity.run(async () => {
      const account = await this.database.findLoginAccount(email);
      // Missing accounts take the same Argon2id path as incorrect credentials.
      const matches = await verify(
        account?.passwordHash ?? this.missingAccountHash,
        payload.password,
      );
      if (!account || !matches) throw new UnauthorizedException();

      const now = new Date();
      const session = issueSession(account.id, now);
      const user = await this.database.createLoginSession(
        { ...session.record, last_seen_at: now, user_agent: null, ip_address: null },
        account.passwordHash,
        requestId,
      );
      if (!user) throw new UnauthorizedException();

      return {
        success: true,
        data: { ...session.credentials, user },
        meta: { requestId },
      };
    });
  }
}
