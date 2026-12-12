import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ResetPasswordRateGuard } from './reset-password-rate.guard';
import { ResetPasswordService } from './reset-password.service';
import { ResetPasswordDto } from './reset-password.dto';

@Controller('auth')
export class ResetPasswordController {
  constructor(private readonly resets: ResetPasswordService) {}

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ResetPasswordRateGuard)
  reset(@Body() payload: ResetPasswordDto, @Headers('x-request-id') requestId: string) {
    return this.resets.reset(payload, requestId);
  }
}
