import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationModule } from '../authentication/authentication.module';
import { TransactionsController } from './transactions.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [TransactionsController],
})
export class TransactionsModule {}
