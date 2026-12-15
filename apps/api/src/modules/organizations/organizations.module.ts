import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../../database/database.module';
import { OrganizationsController } from './organizations.controller';

@Module({ imports: [AuthenticationModule, DatabaseModule], controllers: [OrganizationsController] })
export class OrganizationsModule {}
