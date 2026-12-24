import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationModule } from '../authentication/authentication.module';
import { FinancingApplicationsController } from './financing-applications.controller';
import { FinancingProductsController } from './financing-products.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [FinancingApplicationsController, FinancingProductsController],
})
export class FinancingApplicationsModule {}
