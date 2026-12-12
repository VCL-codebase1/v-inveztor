import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationCapacity } from './authentication-capacity.service';
import { LoginController } from './login.controller';
import { LoginRateGuard } from './login-rate.guard';
import { LoginService } from './login.service';
import { RefreshController } from './refresh/refresh.controller';
import { RefreshRateGuard } from './refresh/refresh-rate.guard';
import { RefreshService } from './refresh/refresh.service';
import { RegistrationController } from './registration.controller';
import { RegistrationRateGuard } from './registration-rate.guard';
import { RegistrationService } from './registration.service';

@Module({
  imports: [DatabaseModule],
  controllers: [RegistrationController, LoginController, RefreshController],
  providers: [
    AuthenticationCapacity,
    RegistrationRateGuard,
    RegistrationService,
    LoginRateGuard,
    LoginService,
    RefreshRateGuard,
    RefreshService,
  ],
})
export class AuthenticationModule {}
