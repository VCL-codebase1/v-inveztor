import type { components } from '@v-inveztor/contracts';
import { IsAscii, IsEmail } from 'class-validator';

type ResendVerification = components['schemas']['ResendVerificationRequest'];

export class ResendVerificationDto implements ResendVerification {
  @IsAscii()
  @IsEmail({ allow_utf8_local_part: false })
  email!: string;
}
