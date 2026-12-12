import { createHash, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../../database/database.service';
import { AttemptLimit } from '../attempt-limits';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import type { PasswordResetRequestDto } from './password-reset-request.dto';

export const passwordResetRequestsPerEmail = 4;

@Injectable()
export class PasswordResetRequestService {
  private readonly attempts = new AttemptLimit(passwordResetRequestsPerEmail);

  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async requestReset(
    payload: PasswordResetRequestDto,
    requestId: string,
  ): Promise<components['schemas']['MessageResponse']> {
    const email = payload.email.toLowerCase();
    this.attempts.consume(createHash('sha256').update(email).digest('hex'));

    await this.capacity.run(() =>
      this.database.queuePasswordResetRequest(randomUUID(), email, requestId),
    );

    return {
      success: true,
      data: {
        message: 'If the account is eligible, the password reset request has been accepted.',
      },
      meta: { requestId },
    };
  }
}
