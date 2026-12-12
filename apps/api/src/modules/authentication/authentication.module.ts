import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { RegistrationController } from './registration.controller';
import { RegistrationRateGuard } from './registration-rate.guard';
import { RegistrationService } from './registration.service';

@Module({
  imports: [DatabaseModule],
  controllers: [RegistrationController],
  providers: [RegistrationRateGuard, RegistrationService],
})
export class AuthenticationModule {}
