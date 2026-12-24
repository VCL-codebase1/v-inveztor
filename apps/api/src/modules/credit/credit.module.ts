import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../../database/database.module';
import { CreditController } from './credit.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [CreditController],
})
export class CreditModule {}
