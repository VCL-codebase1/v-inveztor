import { redirect } from 'next/navigation';
import { organizationWriter } from '../invoices/permissions';
import { createFinancingApplication } from './create-action';
import { FinanceDraftForm } from './create-form';
import type { FinancingIntakeSource } from './types';

export async function FinancingIntake({
  access,
  source,
  cap,
}: {
  access: string;
  source: FinancingIntakeSource;
  cap: string;
}) {
  const writer = await organizationWriter(access, source.organizationId, 'vendor');
  if (writer.status === 401) redirect('/sign-in?expired=1');
  if (writer.status === 403 || writer.status === 404) return null;
  if (!writer.profileId || !writer.organization)
    return <p role="status">Financing access could not be confirmed. Reload to try again.</p>;
  if (writer.organization.status !== 'active') return null;

  const title =
    source.productType === 'invoice_discounting'
      ? 'Invoice discounting'
      : 'Purchase order financing';
  return (
    <section aria-labelledby="financing-intake">
      <h3 id="financing-intake">{title}</h3>
      <FinanceDraftForm
        action={createFinancingApplication.bind(null, source, writer.profileId)}
        currency={source.currency}
        cap={cap}
      />
    </section>
  );
}
