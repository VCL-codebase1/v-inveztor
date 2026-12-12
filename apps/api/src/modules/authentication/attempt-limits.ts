import { HttpException, HttpStatus } from '@nestjs/common';
import type { Request } from 'express';

const windowMs = 60_000;
const maximumTrackedKeys = 4096;

export class AttemptLimit {
  private readonly attempts = new Map<string, number>();
  private windowEnds = performance.now() + windowMs;

  constructor(private readonly maxAttempts: number) {}

  consume(key: string): void {
    const now = performance.now();
    if (now >= this.windowEnds) {
      this.attempts.clear();
      this.windowEnds = now + windowMs;
    }
    const count = this.attempts.get(key);
    if (
      (count ?? 0) >= this.maxAttempts ||
      (count === undefined && this.attempts.size >= maximumTrackedKeys)
    ) {
      throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
    }
    this.attempts.set(key, (count ?? 0) + 1);
  }
}

export function connectionSource(request: Request): string {
  return request.ip ?? request.socket.remoteAddress ?? 'unknown';
}
