import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AccessSessionService } from './access-session.service';
import { AuthenticationCapacity } from './authentication-capacity.service';
import { LoginController } from './login.controller';
import { LoginRateGuard } from './login-rate.guard';
import { LoginService } from './login.service';
import { LogoutController } from './logout/logout.controller';
import { LogoutRateGuard } from './logout/logout-rate.guard';
import { LogoutService } from './logout/logout.service';
import { PasswordResetRequestController } from './password-reset-request/password-reset-request.controller';
import { PasswordResetRequestRateGuard } from './password-reset-request/password-reset-request-rate.guard';
import { PasswordResetRequestService } from './password-reset-request/password-reset-request.service';
import { RefreshController } from './refresh/refresh.controller';
import { RefreshRateGuard } from './refresh/refresh-rate.guard';
import { RefreshService } from './refresh/refresh.service';
import { RegistrationController } from './registration.controller';
import { RegistrationRateGuard } from './registration-rate.guard';
import { RegistrationService } from './registration.service';
import { ResetPasswordController } from './reset-password/reset-password.controller';
import { ResetPasswordRateGuard } from './reset-password/reset-password-rate.guard';
import { ResetPasswordService } from './reset-password/reset-password.service';
import { ResendVerificationController } from './resend-verification/resend-verification.controller';
import { ResendVerificationRateGuard } from './resend-verification/resend-verification-rate.guard';
import { ResendVerificationService } from './resend-verification/resend-verification.service';
import { VerifyEmailController } from './verify-email/verify-email.controller';
import { VerifyEmailRateGuard } from './verify-email/verify-email-rate.guard';
import { VerifyEmailService } from './verify-email/verify-email.service';

@Module({
  imports: [DatabaseModule],
  controllers: [
    RegistrationController,
    LoginController,
    RefreshController,
    LogoutController,
    PasswordResetRequestController,
    ResetPasswordController,
    VerifyEmailController,
    ResendVerificationController,
  ],
  exports: [AccessSessionService],
  providers: [
    AccessSessionService,
    AuthenticationCapacity,
    RegistrationRateGuard,
    RegistrationService,
    LoginRateGuard,
    LoginService,
    RefreshRateGuard,
    RefreshService,
    LogoutRateGuard,
    LogoutService,
    PasswordResetRequestRateGuard,
    PasswordResetRequestService,
    ResetPasswordRateGuard,
    ResetPasswordService,
    VerifyEmailRateGuard,
    VerifyEmailService,
    ResendVerificationRateGuard,
    ResendVerificationService,
  ],
})
export class AuthenticationModule {}
