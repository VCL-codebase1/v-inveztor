import createClient from 'openapi-fetch';
import type { paths } from '@v-inveztor/contracts';

export function createInveztorClient(baseUrl: string, fetch?: typeof globalThis.fetch) {
  return createClient<paths>({ baseUrl, fetch });
}
