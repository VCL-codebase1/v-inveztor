import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../../database/database.service';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import { digestToken } from '../credentials';

@Injectable()
export class VerifyEmailService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async verify(
    token: string,
    requestId: string,
  ): Promise<components['schemas']['MessageResponse']> {
    const verified = await this.capacity.run(() =>
      this.database.consumeEmailVerificationToken(digestToken(token), requestId),
    );
    if (!verified) throw new UnauthorizedException();
    return {
      success: true,
      data: { message: 'Email verified successfully.' },
      meta: { requestId },
    };
  }
}
