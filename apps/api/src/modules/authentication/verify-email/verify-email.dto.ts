import type { components } from '@v-inveztor/contracts';
import { IsString } from 'class-validator';

type VerifyContactRequest = components['schemas']['VerifyContactRequest'];

export class VerifyEmailDto implements VerifyContactRequest {
  @IsString()
  token!: string;
}
