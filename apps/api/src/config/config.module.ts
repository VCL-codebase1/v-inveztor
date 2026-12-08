import { Global, Module } from '@nestjs/common';
import { API_ENV, parseEnvironment } from './environment';

@Global()
@Module({
  providers: [{ provide: API_ENV, useFactory: () => parseEnvironment(process.env) }],
  exports: [API_ENV],
})
export class ConfigModule {}
