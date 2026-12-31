import { usePreview } from '../Shell';
import { Blank } from './Start';
import { numeric, ngn, earnings } from './model';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Avatar, Badge, Bar, Card, Filters, Hero, Stats, Table } from '../Ui';
import { DocumentsNavIcon } from '../../portal/PortalSidebarIcons';
const delta = 'Delta Logistics',
  abc = 'ABC Distribution';
export const opportunities = [
  ['PO-0041', delta, 'Starter', '₦1,800,000', '₦1,440,000', 7, '2.85%', 'Live', '04:12:30'],
  ['PO-0038', abc, 'Standard', '₦3,200,000', '₦2,560,000', 18, '2.85%', 'Closed', ''],
  ['PO-0043', abc, 'Standard', '₦2,450,000', '₦1,960,000', 10, '2.85%', 'Upcoming', '02:10:00'],
  ['PO-0045', abc, 'High ticket', '₦50,000,000', '₦40,000,000', 59, '5.7%', 'Upcoming', '05:30:00'],
  [
    'PO-1102',
    'Unity Telecoms Ltd',
    'Starter',
    '₦2,000,000',
    '₦1,600,000',
    52,
    '5.7%',
    'Upcoming',
    '18:00:00',
  ],
  [
    'PO-1107',
    'Crown Cement Plc',
    'Standard',
    '₦6,500,000',
    '₦5,200,000',
    90,
    '8.5%',
    'Upcoming',
    '22:00:00',
  ],
] as const;
export const bids = [
  ['PO-0041', delta, '₦1,440,000', '2.6%', '₦37,440', 'Pending funds', 'Active'],
  ['PO-0036', delta, '₦1,680,000', '2.85%', '₦47,880', 'Confirmed', 'Accepted'],
  ['PO-0033', 'Lagos Freight Co.', '₦784,000', '2.85%', '₦22,344', 'Confirmed', 'Accepted'],
  ['PO-0031', delta, '₦960,000', '2.85%', '₦27,360', 'Confirmed', 'Accepted'],
  ['PO-0029', abc, '₦1,200,000', '2.85%', '₦34,200', 'Confirmed', 'Accepted'],
  [
    'PO-0027',
    '—',
    '₦900,000',
    '2.85%',
    '₦25,650',
    'Cancelled · not selected',
    'Rejected or expired',
  ],
  [
    'PO-0024',
    '—',
    '₦640,000',
    '2.85%',
    '₦18,240',
    'Failed · not funded in time',
    'Rejected or expired',
  ],
] as const;
export function Lifecycle({ wallet = false }) {
  return (
    <section className="fi-life">
      <h3>{wallet ? 'How your money moves' : 'Bid lifecycle'}</h3>
      <div>
        {(wallet
          ? ['Your Operational Account', 'Your wallet', 'Platform settlement account', 'Vendor']
          : ['Submitted and locked', 'Won or lost', 'Funded or expired']
        ).map((label) => (
          <div key={label}>
            <DocumentsNavIcon />
            {label}
          </div>
        ))}
      </div>
      <p>
        {wallet
          ? 'You bid from your wallet. You need 1.5× the invoice value available to bid, and it stays committed while the bid is active. If you win, the amount of your bid is debited and the rest is released. The platform does not hold your money. It sits with its partner bank.'
          : 'A bid can only be placed while an auction is live. Once submitted it is final. It cannot be changed or withdrawn.'}
      </p>
    </section>
  );
}
export function Opportunity({
  item,
  view = false,
}: {
  item: (typeof opportunities)[number];
  view?: boolean;
}) {
  const { base } = usePreview();
  return (
    <Link className={view ? 'lp-outline' : ''} href={base + '/opportunities?number=' + item[0]}>
      {view ? 'View' : item[0]}
    </Link>
  );
}
export function Buyer({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-[10px]">
      <Avatar name={name} />
      {name}
    </div>
  );
}
export function Market() {
  const {
    empty,
    wallet: { active },
  } = usePreview();
  const [phase, set] = useState('All'),
    [tier, choose] = useState('Any class');
  const rows = opportunities.filter(
    (o) =>
      (tier === 'Any class' || tier === o[2]) &&
      (phase === 'All' ||
        phase === (active[o[0]] ? 'Live' : o[7]) ||
        (phase === 'With my bid' && active[o[0]])),
  );
  return (
    <>
      <Hero
        title="Opportunities"
        description="Approved purchase orders from blue-chip buyers, ready for your bid."
        tags={['5 open', '80% financed · 6-hour funding']}
      />
      <Filters
        options={['All', 'Upcoming', 'Live', 'Closed', 'With my bid']}
        value={phase}
        onChange={set}
      />
      <Filters
        options={['Any class', 'Starter', 'Standard', 'Premium', 'High ticket']}
        value={tier}
        onChange={choose}
      />
      <Card title={rows.length + (rows.length === 1 ? ' opportunity' : ' opportunities')}>
        <Table
          heads={[
            'Purchase order',
            'buyer',
            'Class',
            'Purchase order',
            'Financeable',
            'Tenor',
            'Rate cap',
            'Phase',
            'Your bid',
          ]}
          rows={rows.map((item) => {
            const [id, buyer, tier, value, amount, days, cap, initialPhase] = item;
            const phase = active[id] ? 'Live' : initialPhase;
            return [
              <Opportunity key="id" item={item} />,
              <Buyer key="buyer" name={buyer} />,
              <Badge key="tier" text={tier} tone="neutral" />,
              value,
              amount,
              <span key="days">
                {days}
                {empty ? ' ' : <br />}
                days
              </span>,
              cap,
              <Badge
                key="phase"
                text={phase}
                tone={phase === 'Closed' ? 'neutral' : phase === 'Live' ? 'blue' : 'amber'}
              />,
              active[id] ? (
                <Badge key="bid" text="Pending funds" />
              ) : (
                <span key="none" className="text-[#8998af]">
                  None
                </span>
              ),
            ];
          })}
        />
      </Card>
    </>
  );
}
export function Bids() {
  const [filter, set] = useState('All');
  const {
    base,
    empty,
    wallet: { active, held },
  } = usePreview();
  const list = [
    ...Object.entries(active).map(
      ([id, b]) =>
        [
          id,
          opportunities.find((o) => o[0] === id)![1],
          ngn(b.amount),
          b.rate + '%',
          ngn(earnings(b.amount, b.rate)),
          'Pending funds',
          'Active',
        ] as const,
    ),
    ...(empty ? [] : bids.slice(1)),
  ];
  const rows = list.filter((b) => filter === 'All' || filter === b[6]);
  return (
    <>
      <Hero
        title="My bids"
        description="Every bid you have placed, and where each one stands."
        tags={[Object.keys(active).length + ' active', ngn(held) + ' committed']}
      />
      {!list.length ? (
        <Blank title="No bids yet">
          Bids you place on opportunities show here, with their status from submitted to funded.
        </Blank>
      ) : (
        <>
          <Filters
            options={['All', 'Active', 'Accepted', 'Rejected or expired']}
            value={filter}
            onChange={set}
          />
          <Card title={rows.length + (rows.length === 1 ? ' bid' : ' bids')}>
            <Table
              heads={[
                'Purchase order',
                'buyer',
                'Bid',
                'Share',
                'Rate',
                'Expected return',
                'Status',
                'Rank',
              ]}
              rows={rows.map(([id, buyer, amount, rate, expected, status, group]) => [
                <code key="id">
                  {group === 'Rejected or expired' ? (
                    id
                  ) : (
                    <Link
                      href={
                        base + '/' + (active[id] ? 'opportunities' : 'portfolio') + '?number=' + id
                      }
                    >
                      {id}
                    </Link>
                  )}
                </code>,
                buyer,
                amount,
                active[id]
                  ? Math.round(
                      (active[id].amount / numeric(opportunities.find((o) => o[0] === id)![4])) *
                        100,
                    ) + '%'
                  : '100%',
                rate,
                expected,
                <Badge
                  key="status"
                  text={status}
                  tone={group === 'Rejected or expired' ? 'neutral' : 'blue'}
                />,
                group === 'Active' ? active[id]?.rank : '—',
              ])}
            />
          </Card>
          <Lifecycle />
        </>
      )}
    </>
  );
}
const tabs = ['Active financing 2', 'Expected returns', 'Completed 1'];
export function Portfolio() {
  const { empty } = usePreview();
  const [tab, set] = useState(tabs[0]!);
  const done = tab === tabs[2],
    returns = tab === tabs[1];
  const rows: ReactNode[][] = (done ? [bids[4]] : [bids[1], bids[3]]).map(
    ([id, buyer, amount, rate, expected], i) => [
      <Link key="id" href={'?number=' + id}>
        <code>{id}</code>
      </Link>,
      <Buyer key="buyer" name={buyer} />,
      amount,
      rate,
      <code key="date">{done ? '02/09/2026' : i ? '25/09/2026' : '08/10/2026'}</code>,
      returns || done ? (
        <code key="return">{expected}</code>
      ) : (
        <Bar key="bar" percent={i ? 100 : 82} />
      ),
      <Badge
        key="status"
        text={done ? 'Settled' : i ? 'Confirmed · overdue' : 'Execution in progress'}
        tone={done ? 'green' : i ? 'red' : 'blue'}
      />,
    ],
  );
  return (
    <>
      <Hero
        title="Portfolio"
        description="What you have financed, what it earns, and when it comes back."
        tags={[empty ? '0 active' : '2 active', 'Settled within 24 hours of repayment']}
      />
      {empty ? (
        <Blank title="No investments yet">
          Once you win a funding round, the financing shows here with its progress to maturity and
          what it earns.
        </Blank>
      ) : (
        <>
          <Stats
            items={[
              ['Invested (active)', '₦2,640,000', '2 investments'],
              [
                'Expected returns',
                <span key="r" className="lp-green">
                  ₦75,240
                </span>,
                'At maturity',
              ],
              ['Returns earned', '₦34,200', '1 settled'],
            ]}
          />
          <Filters options={tabs} value={tab} onChange={set} />
          <Card title={tab.replace(/ \d$/, '')}>
            <Table
              heads={[
                'Purchase order',
                'buyer',
                'Financed',
                'Rate',
                done ? 'Settled' : 'Matures',
                done ? 'Earned' : returns ? 'Expected return' : 'Progress',
                'Status',
              ]}
              rows={rows}
            />
          </Card>
        </>
      )}
    </>
  );
}
