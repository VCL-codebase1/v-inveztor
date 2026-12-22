import { bearer, identityClient } from '../../lib/identity';

export async function listOrganizations(token: string, cursor?: string) {
  try {
    const { data, response } = await identityClient().GET('/organizations', {
      headers: bearer(token),
      params: { query: { cursor } },
    });
    return { result: data?.success ? data.data : undefined, status: response.status };
  } catch {
    return { status: 503 };
  }
}
