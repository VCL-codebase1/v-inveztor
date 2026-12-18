import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../../database/database.module';
import { InvoicesController } from './invoices.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [InvoicesController],
})
export class InvoicesModule {}
