import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { DatabaseService } from '../../../database/database.service';
import { AuthenticationCapacity } from '../authentication-capacity.service';
import { accessLifetimeSeconds, digestToken, issueToken } from '../credentials';
import type { RefreshDto } from './refresh.dto';

@Injectable()
export class RefreshService {
  constructor(
    private readonly database: DatabaseService,
    private readonly capacity: AuthenticationCapacity,
  ) {}

  async refresh(
    payload: RefreshDto,
    requestId: string,
  ): Promise<components['schemas']['AuthSessionResponse']> {
    return this.capacity.run(async () => {
      const access = issueToken();
      const refresh = issueToken();
      const rotated = await this.database.rotateRefreshSession({
        presentedDigest: digestToken(payload.refreshToken),
        replacementAccessDigest: access.digest,
        replacementRefreshDigest: refresh.digest,
        accessLifetimeSeconds,
        requestId,
      });
      if (!rotated) throw new UnauthorizedException();

      return {
        success: true,
        data: {
          accessToken: access.value,
          refreshToken: refresh.value,
          tokenType: 'Bearer',
          ...rotated,
        },
        meta: { requestId },
      };
    });
  }
}
