import type { components } from '@v-inveztor/contracts';
import { IsString, MinLength } from 'class-validator';

type ConfirmRequest = components['schemas']['PasswordResetConfirmRequest'];

export class ResetPasswordDto implements ConfirmRequest {
  @IsString()
  token!: string;

  @IsString()
  @MinLength(12)
  newPassword!: string;
}
