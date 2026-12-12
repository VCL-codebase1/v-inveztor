import { createHash, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../../database/database.service';
import { AttemptLimit } from '../attempt-limits';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import type { ResendVerificationDto } from './resend-verification.dto';

export const verificationResendsPerEmail = 4;

@Injectable()
export class ResendVerificationService {
  private readonly attempts = new AttemptLimit(verificationResendsPerEmail);

  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async resend(
    payload: ResendVerificationDto,
    requestId: string,
  ): Promise<components['schemas']['MessageResponse']> {
    const email = payload.email.toLowerCase();
    this.attempts.consume(createHash('sha256').update(email).digest('hex'));

    await this.capacity.run(() =>
      this.database.queueVerificationResend(randomUUID(), email, requestId),
    );

    return {
      success: true,
      data: {
        message: 'If the account is eligible, the verification request has been accepted.',
      },
      meta: { requestId },
    };
  }
}
