import { createInveztorClient } from '@v-inveztor/api-client';
import { apiBaseUrl } from './environment';

export function identityClient() {
  return createInveztorClient(apiBaseUrl(), (request) =>
    fetch(request, { cache: 'no-store', signal: AbortSignal.timeout(8000), redirect: 'error' }),
  );
}

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function getProfile(token: string) {
  try {
    const { data, response } = await identityClient().GET('/users/me', {
      headers: bearer(token),
    });
    return { profile: data?.success ? data.data : undefined, status: response.status };
  } catch {
    return { status: 503 };
  }
}

export async function listMySessions(token: string, cursor?: string) {
  try {
    const { data, response } = await identityClient().GET('/users/me/sessions', {
      headers: bearer(token),
      params: { query: { cursor } },
    });
    return { result: data?.success ? data.data : undefined, status: response.status };
  } catch {
    return { status: 503 };
  }
}
