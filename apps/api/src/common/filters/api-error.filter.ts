import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import type { components } from '@v-inveztor/contracts';

const errors: Record<number, [string, string]> = {
  400: ['BAD_REQUEST', 'The request is invalid.'],
  401: ['UNAUTHORIZED', 'Authentication is required.'],
  403: ['FORBIDDEN', 'Access is denied.'],
  404: ['NOT_FOUND', 'The requested resource was not found.'],
  409: ['CONFLICT', 'The request conflicts with the current state.'],
  413: ['PAYLOAD_TOO_LARGE', 'The request body is too large.'],
  415: ['UNSUPPORTED_MEDIA_TYPE', 'The request media type is unsupported.'],
  422: ['UNPROCESSABLE_ENTITY', 'The request could not be processed.'],
  429: ['TOO_MANY_REQUESTS', 'Too many requests.'],
  500: ['INTERNAL_ERROR', 'An unexpected error occurred.'],
  503: ['SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.'],
};

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const requestId = String(response.getHeader('X-Request-Id') ?? '');
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const [code, message] = errors[status] ?? ['HTTP_ERROR', 'The request failed.'];

    if (status >= 500) {
      this.logger.warn({
        event: 'http_failure',
        requestId,
        status,
        errorType: exception instanceof Error ? exception.name : 'UnknownError',
      });
    }

    if (response.headersSent) return;
    if (status === 503) response.setHeader('Retry-After', '5');
    const body: components['schemas']['ErrorResponse'] = {
      success: false,
      error: { code, message, details: [] },
      meta: { requestId },
    };
    response.status(status).json(body);
  }
}
