import { organizationWriter } from '../invoices/permissions';

export async function purchaseOrderWriter(access: string, organizationId: string) {
  const writer = await organizationWriter(access, organizationId, 'vendor');
  if (writer.organization && writer.organization.status !== 'active') {
    return { status: 403, profileId: undefined, organization: undefined };
  }
  return writer;
}
