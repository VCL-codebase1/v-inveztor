import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../../database/database.service';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import { digestToken, hashPassword } from '../credentials';
import type { ResetPasswordDto } from './reset-password.dto';

@Injectable()
export class ResetPasswordService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async reset(
    payload: ResetPasswordDto,
    requestId: string,
  ): Promise<components['schemas']['MessageResponse']> {
    return this.capacity.run(async () => {
      const tokenDigest = digestToken(payload.token);
      // Reject unusable tokens before performing expensive password hashing.
      const target = await this.database.findPasswordResetTarget(tokenDigest);
      if (!target || digestToken(target.email) !== target.recipientEmailDigest) {
        throw new UnauthorizedException();
      }

      const passwordHash = await hashPassword(payload.newPassword);
      const updated = await this.database.consumePasswordResetToken({
        tokenDigest,
        recipientEmailDigest: target.recipientEmailDigest,
        userId: target.userId,
        email: target.email,
        passwordHash,
        requestId,
      });
      if (!updated) throw new UnauthorizedException();

      return {
        success: true,
        data: { message: 'Password reset successfully.' },
        meta: { requestId },
      };
    });
  }
}
