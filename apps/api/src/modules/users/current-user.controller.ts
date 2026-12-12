import { Controller, Get, Headers, Req, UseGuards } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import {
  AccessSessionGuard,
  authenticatedUser,
  type AuthenticatedRequest,
} from '../authentication/access-session.guard';

@Controller('users')
export class CurrentUserController {
  @Get('me')
  @UseGuards(AccessSessionGuard)
  getCurrentUser(
    @Req() request: AuthenticatedRequest,
    @Headers('x-request-id') requestId: string,
  ): components['schemas']['UserResponse'] {
    return { success: true, data: request[authenticatedUser], meta: { requestId } };
  }
}
