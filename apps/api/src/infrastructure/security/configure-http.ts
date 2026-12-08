import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import { ApiErrorFilter } from '../../common/filters/api-error.filter';
import { createRequestValidation } from '../../common/pipes/request-validation';
import type { Environment } from '../../config/environment';
import { correlateRequest } from '../logging/http-logging';

export function configureHttp(app: INestApplication, config: Environment) {
  app.use(helmet());
  app.use(correlateRequest);
  app.enableCors({
    origin: config.CORS_ORIGINS,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
    exposedHeaders: ['X-Request-Id', 'Retry-After'],
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(createRequestValidation());
  app.useGlobalFilters(new ApiErrorFilter());
}
