import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { LoginRateGuard } from './login-rate.guard';
import { LoginService } from './login.service';
import { LoginDto } from './login.dto';

@Controller('auth')
export class LoginController {
  constructor(private readonly authentication: LoginService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(LoginRateGuard)
  login(@Body() payload: LoginDto, @Headers('x-request-id') requestId: string) {
    return this.authentication.login(payload, requestId);
  }
}
