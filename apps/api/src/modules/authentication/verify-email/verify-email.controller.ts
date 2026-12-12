import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { VerifyEmailRateGuard } from './verify-email-rate.guard';
import { VerifyEmailService } from './verify-email.service';
import { VerifyEmailDto } from './verify-email.dto';

@Controller('auth')
export class VerifyEmailController {
  constructor(private readonly verification: VerifyEmailService) {}

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @UseGuards(VerifyEmailRateGuard)
  verify(@Body() payload: VerifyEmailDto, @Headers('x-request-id') requestId: string) {
    return this.verification.verify(payload.token, requestId);
  }
}
