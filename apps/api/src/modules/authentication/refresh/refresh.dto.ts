import type { components } from '@v-inveztor/contracts';
import { IsString } from 'class-validator';

type RefreshSessionRequest = components['schemas']['RefreshSessionRequest'];

export class RefreshDto implements RefreshSessionRequest {
  @IsString()
  refreshToken!: string;
}
