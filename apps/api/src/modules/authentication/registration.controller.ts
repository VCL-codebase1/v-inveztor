import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { RegisterDto } from './register.dto';
import { RegistrationRateGuard } from './registration-rate.guard';
import { RegistrationService } from './registration.service';

@Controller('auth')
export class RegistrationController {
  constructor(private readonly registration: RegistrationService) {}

  @Post('register')
  @UseGuards(RegistrationRateGuard)
  register(@Body() payload: RegisterDto, @Headers('x-request-id') requestId: string) {
    return this.registration.register(payload, requestId);
  }
}
