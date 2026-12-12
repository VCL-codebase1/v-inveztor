import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ResendVerificationRateGuard } from './resend-verification-rate.guard';
import { ResendVerificationDto } from './resend-verification.dto';
import { ResendVerificationService } from './resend-verification.service';

@Controller('auth')
export class ResendVerificationController {
  constructor(private readonly verification: ResendVerificationService) {}

  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ResendVerificationRateGuard)
  resend(@Body() payload: ResendVerificationDto, @Headers('x-request-id') requestId: string) {
    return this.verification.resend(payload, requestId);
  }
}
