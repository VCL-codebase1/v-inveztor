'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/portal/ui/Modal';
import { toast } from '@/lib/portal/toast';
import { useVendorIdentity, useVendorPortal, vendorPortalActions } from '@/lib/vendor-portal/store';
import { InvoiceDetailHeaderCards } from './detail/InvoiceDetailHeaderCards';
import { InvoiceDetailInfoCard } from './detail/InvoiceDetailInfoCard';
import { InvoiceDetailLatePaymentCard } from './detail/InvoiceDetailLatePaymentCard';
import { InvoiceDetailRemindersCard } from './detail/InvoiceDetailRemindersCard';
import { InvoiceDetailStepper } from './detail/InvoiceDetailStepper';
import { InvoiceDetailWithdrawCard } from './detail/InvoiceDetailWithdrawCard';

interface InvoiceDetailViewProps {
  invoiceId: string;
  source?: 'invoices' | 'financing';
}

export function InvoiceDetailView({ invoiceId, source = 'invoices' }: InvoiceDetailViewProps) {
  const { invoices } = useVendorPortal();
  const { vendorName } = useVendorIdentity();
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const invoice = invoices.find((i) => i.id === invoiceId) ?? null;

  const canWithdraw =
    invoice?.status === 'pending_principal_confirmation' ||
    invoice?.status === 'approved_by_principal';
  const isPendingConfirmation = invoice?.status === 'pending_principal_confirmation';

  const displayStatus = invoice?.effectiveStatus || invoice?.status || '';
  const invoiceAmount = Number(invoice?.amountInNaira || 0);
  const financedRateAmount = Number(
    invoice?.financedAmountEffective ?? invoice?.financedAmount ?? invoiceAmount * 0.8,
  );

  const backHref = source === 'financing' ? '/vendors/financing' : '/vendors/invoices';
  const backLabel = source === 'financing' ? '← Back to financing' : '← All invoices';

  if (!invoice) {
    return (
      <div className="space-y-4">
        <Link
          href={backHref}
          className="inline-flex text-xs font-semibold text-[#0D2242] hover:underline dark:text-[#4DB69D]"
        >
          {backLabel}
        </Link>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-[#0B1526] dark:text-white">Invoice not found</h3>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            It may have been removed, or the link is incorrect.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="font-jakarta space-y-6">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D2242] hover:underline dark:text-[#4DB69D]"
        >
          {backLabel}
        </Link>
      </div>

      <InvoiceDetailHeaderCards
        invoice={invoice}
        invoiceAmount={invoiceAmount}
        displayStatus={displayStatus}
      />
      <InvoiceDetailStepper status={displayStatus} />
      <InvoiceDetailInfoCard invoice={invoice} financedRateAmount={financedRateAmount} />

      {displayStatus.toLowerCase() === 'overdue' && invoice.latePayment && (
        <InvoiceDetailLatePaymentCard latePayment={invoice.latePayment} />
      )}

      {isPendingConfirmation && (
        <InvoiceDetailRemindersCard
          invoice={invoice}
          invoiceAmount={invoiceAmount}
          vendorName={vendorName}
          isPendingConfirmation={isPendingConfirmation}
          reminding={false}
          onSendReminder={() => {
            vendorPortalActions.remindPrincipal(invoice.id);
            toast.success('Reminder sent to the corporate buyer.');
          }}
        />
      )}

      {canWithdraw && (
        <InvoiceDetailWithdrawCard
          withdrawing={false}
          onWithdraw={() => setConfirmWithdraw(true)}
        />
      )}

      <ConfirmDialog
        open={confirmWithdraw}
        title="Withdraw this invoice?"
        description="It will be removed from principal confirmation and cannot be financed unless you submit it again."
        okText="Withdraw"
        danger
        onConfirm={() => {
          vendorPortalActions.withdrawInvoice(invoice.id);
          toast.success('Invoice successfully withdrawn.');
        }}
        onClose={() => setConfirmWithdraw(false)}
      />
    </div>
  );
}
