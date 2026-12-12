import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';
import { AuthenticationModule } from './modules/authentication/authentication.module';

@Module({ imports: [ConfigModule, HealthModule, AuthenticationModule] })
export class AppModule {}
