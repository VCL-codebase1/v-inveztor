import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';
import { AuthenticationModule } from './modules/authentication/authentication.module';
import { UsersModule } from './modules/users/users.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { VerificationModule } from './modules/verification/verification.module';
import { CreditModule } from './modules/credit/credit.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { FinancingApplicationsModule } from './modules/financing-applications/financing-applications.module';
import { PurchaseOrdersModule } from './modules/purchase-orders/purchase-orders.module';
import { InvestmentOpportunitiesModule } from './modules/investment-opportunities/investment-opportunities.module';
import { TransactionsModule } from './modules/transactions/transactions.module';

@Module({
  imports: [
    ConfigModule,
    HealthModule,
    AuthenticationModule,
    UsersModule,
    OrganizationsModule,
    VerificationModule,
    CreditModule,
    InvoicesModule,
    PurchaseOrdersModule,
    FinancingApplicationsModule,
    InvestmentOpportunitiesModule,
    TransactionsModule,
  ],
})
export class AppModule {}
