'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useVendorPortal } from '@/lib/vendor-portal/store';
import { InvoicesEmptyState } from './InvoicesEmptyState';
import { InvoicesFilterTabs, type FilterTab } from './InvoicesFilterTabs';
import { InvoicesHeroBanner } from './InvoicesHeroBanner';
import { InvoicesTable } from './InvoicesTable';
import { useSubmitInvoice } from './SubmitInvoiceContext';

const stripSuffixes = (str: string) =>
  str
    .toLowerCase()
    .replace(/\s+(ltd|limited|plc|llc|co|corp|corporation)\.?$/gi, '')
    .replace(/[^a-z0-9]/g, '');

export function VendorInvoicesView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { invoices, principals, isVerified } = useVendorPortal();
  const { openSubmitInvoice } = useSubmitInvoice();

  const principalFilter = searchParams?.get('principal') ?? null;
  const [clearedPrincipal, setClearedPrincipal] = useState<string | null>(null);
  const selectedPrincipal = clearedPrincipal === principalFilter ? null : principalFilter;
  const [activeTab, setActiveTab] = useState<FilterTab>('All');

  // `?submit=true` deep link opens the submit flow (e.g. from the header on other pages).
  const wantsSubmit = searchParams?.get('submit') === 'true';
  useEffect(() => {
    if (wantsSubmit) openSubmitInvoice();
  }, [wantsSubmit, openSubmitInvoice]);

  const totalAmountInNaira = useMemo(
    () => invoices.reduce((sum, i) => sum + (parseFloat(i.amountInNaira) || 0), 0),
    [invoices],
  );

  const filteredInvoices = useMemo(
    () =>
      invoices.filter((item) => {
        if (selectedPrincipal) {
          const name = stripSuffixes(item.principalName || '');
          const target = stripSuffixes(selectedPrincipal);
          const matches =
            name === target ||
            (target.length > 2 && name.includes(target)) ||
            (name.length > 2 && target.includes(name)) ||
            item.principalId === selectedPrincipal;
          if (!matches) return false;
        }
        const st = (item.status || '').toLowerCase();
        switch (activeTab) {
          case 'All':
            return true;
          case 'Pending':
            return st === 'pending_principal_confirmation';
          case 'Approved':
            return st === 'approved_by_principal';
          case 'Live auction':
            return st === 'live_auction';
          case 'Active':
            return st === 'active' || st === 'funded';
          case 'Overdue':
            return st === 'overdue';
          case 'Settled':
            return st === 'settled';
          case 'NQFT':
            return st === 'rejected_by_principal' || st === 'nqft';
          case 'Withdrawn':
            return st === 'withdrawn';
          default:
            return true;
        }
      }),
    [invoices, selectedPrincipal, activeTab],
  );

  const hasPrincipals = principals.length > 0;

  return (
    <>
      <InvoicesHeroBanner totalCount={invoices.length} totalValue={totalAmountInNaira} />

      <InvoicesFilterTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        selectedPrincipal={selectedPrincipal}
        onClearPrincipal={() => {
          if (principalFilter) setClearedPrincipal(principalFilter);
          router.replace('/vendors/invoices');
        }}
      />

      {invoices.length === 0 ? (
        <InvoicesEmptyState
          hasPrincipals={hasPrincipals}
          isVerified={isVerified}
          onSubmitInvoice={openSubmitInvoice}
          onAddPrincipalFirst={() => router.push('/vendors/principals')}
        />
      ) : (
        <InvoicesTable invoices={filteredInvoices} onNewInvoiceClick={openSubmitInvoice} />
      )}
    </>
  );
}
