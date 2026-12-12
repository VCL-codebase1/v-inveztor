import type { components } from '@v-inveztor/contracts';
import { IsString } from 'class-validator';

type LoginRequest = components['schemas']['LoginRequest'];

export class LoginDto implements LoginRequest {
  @IsString()
  identifier!: string;

  @IsString()
  password!: string;
}
