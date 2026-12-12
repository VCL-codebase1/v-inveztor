import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { RefreshRateGuard } from './refresh-rate.guard';
import { RefreshService } from './refresh.service';
import { RefreshDto } from './refresh.dto';

@Controller('auth')
export class RefreshController {
  constructor(private readonly sessions: RefreshService) {}

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RefreshRateGuard)
  refresh(@Body() payload: RefreshDto, @Headers('x-request-id') requestId: string) {
    return this.sessions.refresh(payload, requestId);
  }
}
