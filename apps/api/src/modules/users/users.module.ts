import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module';
import { CurrentUserController } from './current-user.controller';

@Module({ imports: [AuthenticationModule], controllers: [CurrentUserController] })
export class UsersModule {}
