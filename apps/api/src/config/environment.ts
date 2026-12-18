import { z } from 'zod';

const origin = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
}, 'Use an exact HTTP(S) origin');

const databaseUrl = z.string().refine((value) => {
  const url = URL.parse(value);
  return Boolean(
    url?.hostname && ['postgres:', 'postgresql:'].includes(url.protocol) && url.pathname.length > 1,
  );
}, 'Specify the PostgreSQL host and database');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: databaseUrl,
  REGISTRATION_ENABLED: z.enum(['true', 'false']).optional(),
  LOGIN_ENABLED: z.enum(['true', 'false']).optional(),
  REFRESH_ENABLED: z.enum(['true', 'false']).optional(),
  PASSWORD_RESET_REQUEST_ENABLED: z.enum(['true', 'false']).optional(),
  PASSWORD_RESET_ENABLED: z.enum(['true', 'false']).optional(),
  EMAIL_VERIFICATION_ENABLED: z.enum(['true', 'false']).optional(),
  VERIFICATION_RESEND_ENABLED: z.enum(['true', 'false']).optional(),
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) => (value ? value.split(',').map((entry) => entry.trim()) : []))
    .pipe(z.array(origin)),
  DOCUMENT_UPLOAD_BASE_URL: origin.default('https://uploads.v-inveztor.invalid'),
});

export type Environment = z.infer<typeof schema>;
export const API_ENV = Symbol('API_ENV');

export function parseEnvironment(env: NodeJS.ProcessEnv): Environment {
  const result = schema.safeParse(env);
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map(({ path }) => path[0]))];
    throw new Error(`Invalid API environment: ${keys.join(', ')}`);
  }
  return result.data;
}
