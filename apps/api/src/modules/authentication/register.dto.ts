import type { components } from '@v-inveztor/contracts';
import {
  IsAscii,
  IsEmail,
  IsString,
  Length,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';

type RegisterRequest = components['schemas']['RegisterRequest'];

export class RegisterDto implements RegisterRequest {
  @IsAscii()
  @IsEmail({ allow_utf8_local_part: false })
  email!: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  @Matches(/^\+[1-9][0-9]{1,14}$/u)
  phoneNumber?: string;

  @IsString()
  @MinLength(12)
  password!: string;

  @IsString()
  @Length(1, 100)
  firstName!: string;

  @IsString()
  @Length(1, 100)
  lastName!: string;
}
