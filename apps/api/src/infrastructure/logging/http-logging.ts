import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function correlateRequest(request: Request, response: Response, next: NextFunction) {
  const supplied = request.get('X-Request-Id');
  const valid = supplied === undefined || supplied.length <= 128;
  const requestId = supplied && valid ? supplied : randomUUID();
  response.setHeader('X-Request-Id', requestId);
  response.setHeader('Cache-Control', 'no-store');
  request.headers['x-request-id'] = requestId;
  const start = performance.now();
  response.once('finish', () => {
    logger.log({
      event: 'http_request',
      requestId,
      method: request.method,
      route: typeof request.route?.path === 'string' ? request.route.path : undefined,
      status: response.statusCode,
      durationMs: Math.round(performance.now() - start),
    });
  });
  if (!valid) {
    response.status(400).json({
      success: false,
      error: { code: 'BAD_REQUEST', message: 'Invalid X-Request-Id header.', details: [] },
      meta: { requestId },
    });
    return;
  }
  next();
}
