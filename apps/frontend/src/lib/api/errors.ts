import type { components } from '@v-inveztor/contracts';

type ErrorBody = components['schemas']['ErrorResponse'];

/** Error thrown by every contract call; mirrors the contract's `ErrorResponse` envelope. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: components['schemas']['ErrorDetail'][];
  readonly requestId?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    details: components['schemas']['ErrorDetail'][] = [],
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }

  static fromBody(status: number, body: ErrorBody): ApiError {
    return new ApiError(
      status,
      body.error.code,
      body.error.message,
      body.error.details,
      body.meta?.requestId,
    );
  }

  static network(cause?: unknown): ApiError {
    const err = new ApiError(
      0,
      'network_error',
      "We couldn't reach the server. Check your connection and try again.",
    );
    if (cause) err.cause = cause;
    return err;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isValidation() {
    return this.status === 400 || this.status === 422;
  }
  get isRetryable() {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }

  /** `field -> message` map for inline form errors (from `details[].field`). */
  get fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.details) if (d.field && !out[d.field]) out[d.field] = d.message;
    return out;
  }
}
