import { z } from 'zod';

const baseUrl = z.string().refine((value) => {
  const url = URL.parse(value);
  return (
    url &&
    ['http:', 'https:'].includes(url.protocol) &&
    url.pathname === '/api/v1' &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash
  );
});

export function apiBaseUrl(env = process.env): string {
  const result = baseUrl.safeParse(env.API_BASE_URL);
  if (!result.success) throw new Error('API_BASE_URL must be an HTTP(S) URL ending in /api/v1.');
  return result.data;
}
