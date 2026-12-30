import Link from 'next/link';
import { usePreview } from '../Shell';
import { Card, EmptyState, Bar } from '../Ui';
import { TopUp } from './TopUp';
import { ngn } from './model';
export function Blank({
  title,
  children,
  wallet = false,
}: {
  title: string;
  children: string;
  wallet?: boolean;
}) {
  const { base } = usePreview();
  return (
    <EmptyState
      title={title}
      action={
        wallet ? (
          <TopUp label="Top up your wallet" />
        ) : (
          <Link className="lp-primary" href={base + '/opportunities'}>
            Browse opportunities
          </Link>
        )
      }
    >
      {children}
    </EmptyState>
  );
}
export function Start() {
  const {
    base,
    wallet: { balance, active },
  } = usePreview();
  const count = Object.keys(active).length;
  const done = count ? 4 : balance ? 2 : 1;
  return (
    <>
      <Card
        title={
          <>
            Get started <code className="text-xs text-slate-400 ml-1">{done} of 4 done</code>
          </>
        }
      >
        <div className="px-5">
          <Bar percent={done * 25} />
        </div>
        {[
          'Account verified',
          'Fund your wallet',
          'Browse opportunities',
          'Place your first bid',
        ].map((title, i) => (
          <div className="lp-row" key={title}>
            <span
              className={
                'rounded-full border size-[30px] grid place-items-center ' +
                (i < done ? 'bg-[#102443] text-white' : 'border-slate-300')
              }
            >
              {i < done ? '✓' : i + 1}
            </span>
            <div className="mr-auto">
              <strong>{title}</strong>
              <small>
                {
                  [
                    'Your account is approved to invest',
                    'Minimum top-up ₦1,000,000 for corporate investors',
                    'Approved purchase orders from blue-chip buyers',
                    balance ? 'Choose a live purchase order' : 'Fund your wallet first',
                  ][i]
                }
              </small>
            </div>
            {i === 1 ? (
              <TopUp label="Top up" />
            ) : i === 3 && !balance ? (
              <button className="lp-primary opacity-40 shadow-none!" disabled>
                Find a purchase order
              </button>
            ) : i >= 2 ? (
              <Link className="lp-outline" href={base + '/opportunities'}>
                {i === 2 ? 'Browse' : 'Find a purchase order'}
              </Link>
            ) : null}
          </div>
        ))}
      </Card>
      <div className="grid sm:grid-cols-2 gap-4">
        {['investments', 'bids'].map((n, i) => (
          <Card key={n} title={'Your ' + n}>
            <div className="text-center py-9">
              {i && count ? (
                <Link href={base + '/bids'}>
                  {count} active · {ngn(Object.values(active).reduce((v, b) => v + b.amount, 0))}
                </Link>
              ) : (
                <>
                  No {n} yet
                  <small className="block text-slate-400">
                    {i ? 'Bids you place show here.' : 'What you finance shows here.'}
                  </small>
                </>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
