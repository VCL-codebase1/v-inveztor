import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuthenticationModule } from '../authentication/authentication.module';
import { PurchaseOrdersController } from './purchase-orders.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [PurchaseOrdersController],
})
export class PurchaseOrdersModule {}
