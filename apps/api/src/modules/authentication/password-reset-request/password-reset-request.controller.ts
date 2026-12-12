import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { PasswordResetRequestRateGuard } from './password-reset-request-rate.guard';
import { PasswordResetRequestDto } from './password-reset-request.dto';
import { PasswordResetRequestService } from './password-reset-request.service';

@Controller('auth')
export class PasswordResetRequestController {
  constructor(private readonly resets: PasswordResetRequestService) {}

  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(PasswordResetRequestRateGuard)
  requestReset(
    @Body() payload: PasswordResetRequestDto,
    @Headers('x-request-id') requestId: string,
  ) {
    return this.resets.requestReset(payload, requestId);
  }
}
