import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../../database/database.module';
import { BidsController } from './bids.controller';
import { InvoicesController } from './invoices.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [InvoicesController, BidsController],
})
export class InvoicesModule {}
