import { useState, useEffect } from 'react';
import { Modal } from './Ui';
import { usePreview } from './Shell';
import Link from 'next/link';
import { Card, Row } from './Ui';
import { orders } from './orders';
import { OrderTable } from './Trading';

export function Trend({ investor = false }: { investor?: boolean } = {}) {
  const points = investor
    ? '22,143 107,126 191,96 276,75 360,50 445,46 529,41 614,67'
    : '22,115 107,105 191,109 276,89 360,77 445,81 529,60 614,40';
  return (
    <svg
      viewBox="0 0 636 207"
      className="w-full"
      role="img"
      aria-label={
        investor
          ? 'Invested capital from March to October'
          : 'Outstanding financing rose from March to October'
      }
    >
      <defs>
        <linearGradient id="lp-line">
          <stop stopColor="#0d2242" />
          <stop offset="1" stopColor="#11a88e" />
        </linearGradient>
        <linearGradient id="lp-fill" x2="0" y2="1">
          <stop stopColor="#11a88e" stopOpacity=".33" />
          <stop offset="1" stopColor="#11a88e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M22 28H614M22 102H614M22 176H614" stroke="#e1e8f2" />
      <polygon points={points + ' 614,190 22,190'} fill="url(#lp-fill)" />
      <polyline
        points={points}
        fill="none"
        stroke="url(#lp-line)"
        strokeWidth="3.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="614" cy={investor ? 67 : 40} r="10" fill="#bfeae2" />
      <circle
        cx="614"
        cy={investor ? 67 : 40}
        r="5.5"
        stroke="#11a88e"
        strokeWidth="3"
        fill="white"
      />
      {'Mar Apr May Jun Jul Aug Sep Oct'.split(' ').map((m, i) => (
        <text key={m} x={22 + i * 84.55} y="206" fontSize="12" textAnchor="middle" fill="#8998af">
          {m}
        </text>
      ))}
    </svg>
  );
}
export function Dashboard() {
  const { empty } = usePreview();
  if (empty) return <GettingStarted />;
  return (
    <>
      <section className="lp-summary">
        <span>Outstanding financing</span>
        <h2>₦18,400,000</h2>
        <p>↑ 4.2% from last week</p>
        <div>
          {[
            ['1', 'Pending confirmation'],
            ['1', 'Live funding rounds'],
            ['₦142M', 'Total financed YTD'],
            ['14', 'Purchase orders funded'],
          ].map(([n, label]) => (
            <span key={label}>
              <code>{n}</code>
              {label}
            </span>
          ))}
        </div>
      </section>
      <div className="lp-alert">
        <b>PO-0031 is 7 days overdue</b>Delta Logistics has not paid. Late fee so far: ₦8,280. Daily
        notices are being sent.
        <Link href="/lpo/transactions?tab=collections">View collections →</Link>
      </div>
      <div className="lp-charts">
        <Card title="Outstanding financing" action={<code>₦18.4M</code>}>
          <div className="px-5 pb-5">
            <Trend />
          </div>
        </Card>
        <Card title="Purchase order mix">
          <div className="lp-mix">
            <div className="lp-ring">
              <span>
                <code>10</code>purchase orders
              </span>
            </div>
            <div className="grow">
              {['Settled / verified', 'Listed & funded', 'Under review', 'Rejected / overdue'].map(
                (name, i) => (
                  <div className="flex items-center gap-2" key={name}>
                    <span
                      style={{ background: ['#13a569', '#11aa91', '#c57a08', '#e43950'][i] }}
                      className="size-[9px] rounded-[3px]"
                    />
                    {name}
                    <code className="ml-auto">{[3, 2, 1, 2][i]}</code>
                  </div>
                ),
              )}
            </div>
          </div>
        </Card>
      </div>
      <div className="lp-lower">
        <div>
          <Card title="Funding rounds awaiting your decision">
            <Row
              title={<code>PO-0041 · ₦1,800,000 · owed by Delta Logistics</code>}
              action={
                <Link className="lp-primary" href="/lpo/bidding">
                  View funding
                </Link>
              }
            >
              3 bids · Closes in 04:12:30
            </Row>
          </Card>
          <Card
            title="Recent purchase orders"
            action={<Link href="/lpo/purchase-orders">View all →</Link>}
          >
            <OrderTable rows={orders.slice(0, 5)} compact />
          </Card>
        </div>
        <div>
          <Card title="Required actions">
            <div className="px-5 pb-2">
              <Assessment />
            </div>
            <Link href="/lpo/documents">
              <Row title="PO-0044 needs documents">buyer requested clarification</Row>
            </Link>
            <Link href="/lpo/disputes">
              <Row title="PO-0039 marked Not eligible">Duplicate PO reference</Row>
            </Link>
          </Card>
          <Card title="Upcoming maturity">
            <Row title={<code>PO-0036 · ₦2,100,000</code>}>Matures 08/10/2026</Row>
          </Card>
        </div>
      </div>
    </>
  );
}

function GettingStarted() {
  const { base, principals, approved, drafts, newOrder } = usePreview();
  const done = 1 + Number(!!principals.length) + Number(!!drafts.length);
  const steps = [
    { title: 'Account verified', note: 'Your business is approved to trade', complete: true },
    {
      title: 'Add your first buyer',
      note: 'An approved, blue-chip buyer you have traded with at least 3 times',
      complete: !!principals.length,
      action: (
        <Link className="lp-primary" href={base + '/principals'}>
          {principals.length ? 'View buyers' : 'Add buyer'}
        </Link>
      ),
    },
    {
      title: 'Request your capability assessment',
      note: 'Needed before your first application',
      action: <Assessment />,
    },
    {
      title: 'Start your first PO application',
      note: approved.length ? 'Choose an approved buyer' : 'Unlocks once a buyer is approved',
      complete: !!drafts.length,
      action: (
        <button className="lp-primary" disabled={!approved.length} onClick={newOrder}>
          New PO application
        </button>
      ),
    },
    {
      title: 'Review your accounts',
      note: 'Buyer, Master and Operational accounts',
      action: (
        <Link className="lp-outline" href={base + '/wallet'}>
          View accounts
        </Link>
      ),
    },
  ];
  return (
    <>
      <section className="lp-summary">
        <span>Outstanding financing</span>
        <h2>₦0</h2>
        <p>Nothing financed yet. Here is how to get started.</p>
        <div>
          {[
            [drafts.length, 'Purchase orders'],
            [0, 'Live funding rounds'],
            [principals.length, 'buyers'],
            ['₦0', 'Total financed'],
          ].map(([n, label]) => (
            <span key={label}>
              <code>{n}</code>
              {label}
            </span>
          ))}
        </div>
      </section>
      <Card
        title={
          <>
            Get started{' '}
            <code className="ml-2 text-xs font-normal text-[#8998af]">{done} of 4 done</code>
          </>
        }
      >
        <div className="mx-5 mb-1.5 h-1.5 overflow-hidden rounded-full bg-[#edf2fa]">
          <div className="h-full bg-[#0d2242]" style={{ width: done * 25 + '%' }} />
        </div>
        {steps.map(({ title, note, action, complete }, index) => (
          <div key={title} className="lp-row lp-step">
            <code data-done={!!complete}>{complete ? '✓' : index + 1}</code>
            <div className="flex-1">
              <strong>{title}</strong>
              <small>{note}</small>
            </div>
            {action}
          </div>
        ))}
      </Card>
      <div className="grid gap-[18px] md:grid-cols-2">
        <Card title="Recent purchase orders">
          {drafts.length ? (
            <OrderTable compact rows={drafts.slice(0, 3)} />
          ) : (
            <div className="py-8 text-center leading-[21px]">
              No purchase orders yet
              <p className="text-[#8998af]">Your submitted purchase orders show here.</p>
            </div>
          )}
        </Card>
        <Card title="Funding rounds awaiting your decision">
          <div className="py-8 text-center leading-[21px]">
            No funding rounds yet
            <p className="text-[#8998af]">Live bidding on your purchase orders shows here.</p>
          </div>
        </Card>
      </div>
    </>
  );
}

function Assessment() {
  const [status, set] = useState('');
  useEffect(() => {
    if (!status.startsWith('Queued')) return;
    const id = setTimeout(() => set(status.slice(7)), 3000);
    return () => clearTimeout(id);
  }, [status]);
  return (
    <Modal
      label={status.startsWith('Queued') ? 'Assessment queued' : status || 'Capability assessment'}
      title="Execution capability assessment"
      submit={status ? 'Request a new assessment' : 'Request assessment'}
      save={status.startsWith('Queued') ? undefined : (d) => set('Queued ' + d.get('result'))}
    >
      <p>
        {status.startsWith('Queued')
          ? 'Your assessment is queued. In this preview it finishes in a few seconds.'
          : status === 'Ineligible'
            ? 'The last assessment found you not eligible. You can request a new assessment.'
            : 'Before your first L/PO application we assess your ability to deliver purchase orders, together with the buyer’s standing. It uses your verified business details.'}
      </p>
      {!status.startsWith('Queued') && (
        <select name="result" aria-label="Preview result">
          <option>Eligible</option>
          <option>Ineligible</option>
        </select>
      )}
    </Modal>
  );
}
