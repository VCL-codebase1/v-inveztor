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

export async function getOrganization(token: string, organizationId: string) {
  try {
    const { data, response } = await identityClient().GET('/organizations/{organizationId}', {
      headers: bearer(token),
      params: { path: { organizationId } },
    });
    return { result: data?.success ? data.data : undefined, status: response.status };
  } catch {
    return { status: 503 };
  }
}

export async function listOrganizationMembers(
  token: string,
  organizationId: string,
  cursor?: string,
) {
  try {
    const { data, response } = await identityClient().GET(
      '/organizations/{organizationId}/members',
      {
        headers: bearer(token),
        params: { path: { organizationId }, query: { cursor } },
      },
    );
    return { result: data?.success ? data.data : undefined, status: response.status };
  } catch {
    return { status: 503 };
  }
}
