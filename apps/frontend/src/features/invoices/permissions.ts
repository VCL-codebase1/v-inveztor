import {
  getOrganization,
  listOrganizationMembers,
} from '@v-inveztor/account/features/organizations/queries';
import { getProfile } from '@v-inveztor/account/lib/identity';

const mutationRoles = ['owner', 'admin', 'finance'];

export function invoiceWriter(access: string, organizationId: string) {
  return organizationWriter(access, organizationId, 'vendor');
}

export async function organizationWriter(
  access: string,
  organizationId: string,
  type: 'vendor' | 'investor',
) {
  const [account, organization] = await Promise.all([
    getProfile(access),
    getOrganization(access, organizationId),
  ]);
  if (account.status === 401 || organization.status === 401) return { status: 401 };
  if (!account.profile) return { status: account.status };
  if (!organization.result) return { status: organization.status };
  if (
    organization.result.type !== type ||
    (type === 'investor' && organization.result.status !== 'active')
  ) {
    return { status: 403 };
  }

  const visited = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const { result, status } = await listOrganizationMembers(access, organizationId, cursor);
    if (!result) return { status };
    const membership = result.members.find((member) => member.userId === account.profile?.id);
    if (membership) {
      return membership.status === 'active' && mutationRoles.includes(membership.role)
        ? { status: 200, profileId: account.profile.id, organization: organization.result }
        : { status: 403 };
    }
    if (!result.page.hasMore || !result.page.nextCursor) return { status: 403 };
    cursor = result.page.nextCursor;
    if (visited.has(cursor)) return { status: 503 };
    visited.add(cursor);
  }
}
