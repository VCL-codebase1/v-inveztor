import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationModule } from '../authentication/authentication.module';
import { FinancingApplicationsController } from './financing-applications.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [FinancingApplicationsController],
})
export class FinancingApplicationsModule {}
