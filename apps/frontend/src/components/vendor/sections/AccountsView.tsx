'use client';

import { PORTAL_CARD } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { VENDOR_PROFILE } from '@/lib/vendor-portal/mock-data';
import { DEMO_ACCOUNTS } from '@/lib/vendor-portal/section-data';
import { cn } from '@/lib/cn';
import { PrimaryAction, SectionCard, SectionIntro, formatNgn } from './SectionUi';
import { TransactionsView } from './TransactionsView';

const KIND_LABEL = {
  wallet: 'Available to withdraw',
  escrow: 'Held until principal pays',
  settlement: 'Repayments received',
};

export function AccountsView() {
  const wallet = DEMO_ACCOUNTS[0]!;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl bg-portal-navy p-6 text-white sm:p-8">
        <p className="text-xs font-semibold tracking-wide text-white/70 uppercase">{wallet.name}</p>
        <p className="font-grotesk mt-2 text-3xl font-semibold sm:text-4xl">
          {formatNgn(wallet.available)}
        </p>
        <p className="mt-1 text-xs text-white/70">
          Ledger balance {formatNgn(wallet.ledger)} · {wallet.accountNumber}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => toast.info('Withdrawals open once the Ledger API is wired')}
            className="cursor-pointer rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#0D2242] active:scale-[0.98]"
          >
            Withdraw to bank
          </button>
          <button
            type="button"
            onClick={() => toast.info('Statement download is not available in the demo')}
            className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/40 active:scale-[0.98]"
          >
            Download statement
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {DEMO_ACCOUNTS.map((a) => (
          <div key={a.id} className={cn(PORTAL_CARD, 'p-5')}>
            <p className="text-xs font-bold text-[#0B1526] dark:text-white">{a.name}</p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">{KIND_LABEL[a.kind]}</p>
            <p className="font-grotesk mt-3 text-xl font-semibold text-[#0B1526] dark:text-white">
              {formatNgn(a.ledger)}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
              Available {formatNgn(a.available)} · {a.accountNumber}
            </p>
          </div>
        ))}
      </div>

      <SectionCard
        title="Payout bank account"
        action={
          <PrimaryAction onClick={() => toast.info('Change bank account from your Profile page')}>
            Change
          </PrimaryAction>
        }
      >
        <div className="flex flex-col gap-1 px-5 py-4 text-xs">
          <p className="font-bold text-[#0B1526] dark:text-white">
            {VENDOR_PROFILE.bank.bankName} · {VENDOR_PROFILE.bank.maskedNumber}
          </p>
          <p className="text-[#64748B] dark:text-slate-400">
            {VENDOR_PROFILE.bank.accountName} · {VENDOR_PROFILE.bank.kind}
          </p>
        </div>
      </SectionCard>

      <SectionIntro text="Latest movements across your accounts." />
      <TransactionsView limit={5} />
    </div>
  );
}
