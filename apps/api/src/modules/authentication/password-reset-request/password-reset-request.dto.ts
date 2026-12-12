import type { components } from '@v-inveztor/contracts';
import { IsAscii, IsEmail } from 'class-validator';

type PasswordResetRequest = components['schemas']['PasswordResetRequest'];

export class PasswordResetRequestDto implements PasswordResetRequest {
  @IsAscii()
  @IsEmail({ allow_utf8_local_part: false })
  email!: string;
}
