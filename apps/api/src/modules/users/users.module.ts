import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../../database/database.module';
import { CurrentUserController } from './current-user.controller';
import { SessionsController } from './sessions.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [CurrentUserController, SessionsController],
})
export class UsersModule {}
