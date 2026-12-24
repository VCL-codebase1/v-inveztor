import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationModule } from '../authentication/authentication.module';
import { InvestmentCommitmentsController } from './investment-commitments.controller';
import { InvestmentOpportunitiesController } from './investment-opportunities.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [InvestmentOpportunitiesController, InvestmentCommitmentsController],
})
export class InvestmentOpportunitiesModule {}
