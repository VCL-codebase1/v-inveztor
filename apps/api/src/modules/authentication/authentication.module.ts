import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationCapacity } from './authentication-capacity.service';
import { LoginController } from './login.controller';
import { LoginRateGuard } from './login-rate.guard';
import { LoginService } from './login.service';
import { RegistrationController } from './registration.controller';
import { RegistrationRateGuard } from './registration-rate.guard';
import { RegistrationService } from './registration.service';

@Module({
  imports: [DatabaseModule],
  controllers: [RegistrationController, LoginController],
  providers: [
    AuthenticationCapacity,
    RegistrationRateGuard,
    RegistrationService,
    LoginRateGuard,
    LoginService,
  ],
})
export class AuthenticationModule {}
