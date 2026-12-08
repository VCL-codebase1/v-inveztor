import 'reflect-metadata';
import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { API_ENV, type Environment } from './config/environment';
import { configureHttp } from './infrastructure/security/configure-http';

async function bootstrap() {
  const logger = new ConsoleLogger({ json: true });
  const app = await NestFactory.create(AppModule, { logger, abortOnError: false });
  const config = app.get<Environment>(API_ENV);
  configureHttp(app, config);
  app.enableShutdownHooks();
  try {
    await app.listen(config.PORT, config.HOST);
  } catch (error) {
    await app.close();
    throw error;
  }
}

void bootstrap().catch(() => {
  new ConsoleLogger({ json: true }).error({ event: 'api_startup_failed' });
  process.exitCode = 1;
});
