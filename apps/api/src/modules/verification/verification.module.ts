import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../../database/database.module';
import { VerificationController } from './verification.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [VerificationController],
})
export class VerificationModule {}
