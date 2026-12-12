import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

@Injectable()
export class AuthenticationCapacity {
  private active = 0;

  async run<T>(operation: () => Promise<T>): Promise<T> {
    if (this.active >= 4) {
      throw new HttpException('Authentication capacity reached', HttpStatus.TOO_MANY_REQUESTS);
    }
    this.active++;
    try {
      return await operation();
    } finally {
      this.active--;
    }
  }
}
