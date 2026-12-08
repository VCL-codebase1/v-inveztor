import { createInveztorClient } from '@v-inveztor/api-client';
import { apiBaseUrl } from './environment';

export async function checkApiConnectivity(
  fetch: typeof globalThis.fetch = globalThis.fetch,
): Promise<boolean> {
  const client = createInveztorClient(apiBaseUrl(), fetch);
  try {
    const { data, response } = await client.GET('/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    return response.ok && data?.success === true && data.data?.status === 'ok';
  } catch {
    return false;
  }
}
