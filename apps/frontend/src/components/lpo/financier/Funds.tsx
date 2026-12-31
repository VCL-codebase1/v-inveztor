import Link from 'next/link';
import { useState } from 'react';
import { WalletActions } from '../Actions';
import { Hero, Card, Stats, Row, Badge, Bar, Filters, Modal, Table } from '../Ui';
import { Csv } from '../Money';
import { usePreview } from '../Shell';
import { Blank } from './Start';
import { ngn, numeric } from './model';
import { ProgressSteps } from '../Ui';
import { Lifecycle, bids, opportunities } from './Market';
const history = [
  ['01/10/2026', 'Settlement · PO-0021', '+₦2,056,500', 'Processing'],
  ['25/09/2026', 'Wallet top-up (failed)', '+₦3,000,000', 'Failed'],
  ['14/09/2026', 'Wallet debit · PO-0033 funding', '-₦784,000', 'Succeeded'],
  ['12/09/2026', 'Wallet debit · PO-0036 funding', '-₦1,680,000', 'Succeeded'],
  ['10/09/2026', 'Wallet top-up', '+₦8,000,000', 'Succeeded'],
  ['02/09/2026', 'Settlement · PO-0029', '+₦1,234,200', 'Succeeded'],
  ['20/08/2026', 'Wallet debit · PO-0031 funding', '-₦960,000', 'Succeeded'],
] as const;
function Amount({ amount, status }: { amount: string; status: string }) {
  return (
    <code
      className={
        status === 'Failed'
          ? 'text-[#8998af] line-through'
          : amount.startsWith('+')
            ? 'lp-green'
            : ''
      }
    >
      {amount}
    </code>
  );
}
function useMovements() {
  const {
    empty,
    wallet: { credits },
  } = usePreview();
  return [
    ...credits.map((n) => ['02/10/2026', 'Wallet top-up', '+' + ngn(n), 'Succeeded'] as const),
    ...(empty ? [] : history),
  ];
}
function Movement({
  row: [date, title, amount, status],
}: {
  row: ReturnType<typeof useMovements>[number];
}) {
  const { base } = usePreview();
  const id = title.match(/PO-\d+/)?.[0];
  if (!id) return title;
  const debit = title.startsWith('Wallet');
  const ref = debit
    ? 'FND-' + (id === 'PO-0036' ? '0310' : id.slice(3)) + ' · ' + id.replace('PO', 'INV')
    : (status === 'Processing' ? 'STL-0222' : 'STL-0211') + ' · ' + id;
  return (
    <Modal
      plain
      wide={debit}
      title={ref}
      label={title}
      cancel="Close"
      footer={
        <Link
          className="lp-primary"
          href={base + (debit ? '/portfolio?number=' + id : '/disputes')}
        >
          {debit ? 'View investment' : 'Raise a dispute'}
        </Link>
      }
    >
      <p>
        {debit ? 'Wallet debit' : 'Settlement'} of {amount.slice(1)} on {date}.{' '}
        {debit ? 'The vendor is credited within 6 hours of bidding closing.' : status}
      </p>
      <ProgressSteps
        completed={status === 'Processing' ? 3 : 6}
        labels={
          debit
            ? ['Pending', 'Initiated', 'Processing', 'Received', 'Reconciled', 'Confirmed']
            : ['Calculated', 'Received', 'Approved', 'Processing', 'Successful', 'Completed']
        }
      />
    </Modal>
  );
}
export function Wallet() {
  const {
    base,
    wallet: { balance, available, held, active },
  } = usePreview();
  const movements = useMovements();
  return (
    <>
      <Hero
        title="Wallet"
        description="Your Master Account, the money you can bid with, and how it moves."
        tags={[ngn(available) + ' available', ngn(held) + ' committed']}
      />
      <Stats
        items={[
          [
            'Wallet (Master Account)',
            ngn(balance),
            'Available ' + ngn(available),
            <WalletActions key="wallet" financier />,
          ],
          [
            'Committed to bids',
            ngn(held),
            Object.keys(active).length +
              ' active bid' +
              (Object.keys(active).length === 1 ? '' : 's'),
          ],
          [
            'GTBank Operational Account',
            <span key="bank" className="text-[17px]">
              ••••3321
            </span>,
            'Your own bank account',
          ],
        ]}
      />
      <Card title="Commitments">
        {Object.entries(active).map(([id, b]) => (
          <Row
            key={id}
            title={
              <code>
                {id} · {ngn(b.hold)} committed
              </code>
            }
            action={<Badge text="Pending funds" />}
          >
            {opportunities.find((o) => o[0] === id)?.[1]} · bid {ngn(b.amount)} at {b.rate}% ·
            released if you lose
          </Row>
        ))}
        {!held && <p className="p-5">Nothing is committed right now.</p>}
      </Card>
      <Card
        title="Recent movements"
        action={<Link href={base + '/transactions'}>All transactions →</Link>}
      >
        {!movements.length && <p className="p-5">No movements yet. Money in and out shows here.</p>}
        {movements.slice(0, 4).map(([date, , amount, status], i) => (
          <Row
            key={date + i}
            title={<Movement row={movements[i]!} />}
            action={<Amount amount={amount} status={status} />}
          >
            {date} · {status === 'Succeeded' ? 'Successful' : status}
          </Row>
        ))}
      </Card>
      <Lifecycle wallet />
    </>
  );
}
const heads = ['Date', 'Description', 'Amount', 'Status'];
export function Transactions() {
  const movements = useMovements();
  const settlements = movements.filter((r) => r[1].startsWith('Settlement'));
  const funding = movements.filter((r) => !r[1].startsWith('Settlement'));
  const [tab, set] = useState('All transactions');
  const rows =
    tab === 'All transactions' ? movements : tab.startsWith('Funding') ? funding : settlements;
  return (
    <>
      <Hero
        title="Transactions"
        description="Money in and out, funding of your wins, and settlements."
        tags={[movements.length + ' entries', 'Fully reconciled']}
      />
      <Filters
        options={[
          'All transactions',
          'Funding ' + funding.length,
          'Settlements ' + settlements.length,
        ]}
        value={tab}
        onChange={set}
      />
      {!movements.length ? (
        <Blank title="No transactions yet" wallet>
          Top-ups, wins and settlements show here, with their status.
        </Blank>
      ) : (
        <Card
          title={tab.replace(/ \d$/, '')}
          action={
            <Csv
              rows={[
                heads,
                ...rows.map(([date, title, amount, status]) => [
                  date,
                  title.replace('PO-', 'INV-'),
                  String(numeric(amount)),
                  status === 'Succeeded' ? 'Successful' : status,
                ]),
              ]}
            />
          }
        >
          <Table
            heads={heads}
            rows={rows.map((row) => {
              const [date, , amount, status] = row;
              return [
                <code key="date">{date}</code>,
                <Movement key="title" row={row} />,
                <Amount key="amount" amount={amount} status={status} />,
                <Badge key="status" text={status} />,
              ];
            })}
          />
        </Card>
      )}
    </>
  );
}
const figures = [
  ['Investments made', 4, 4624000],
  ['Active financing', 2, 2640000],
  ['Expected returns', 2, 75240],
  ['Returns earned', 1, 34200],
  ['Settlements received', 2, 1892440],
] as const;
export function Reports() {
  const { empty } = usePreview();
  const body = (
    <div className="px-5 pt-1 pb-[14px]">
      {figures.map(([name, count, value]) => (
        <div className="lp-figure" key={name}>
          <div className="flex">
            <b className="mr-auto">{name}</b>
            <code>{count}</code>
            <code className="w-[160px] text-right">₦{value.toLocaleString('en-US')}</code>
          </div>
          <Bar percent={Math.max(2, value / 46240)} />
        </div>
      ))}
    </div>
  );
  return (
    <>
      <Hero
        title="Reports"
        description="Investments, active financing, returns and settlements."
        tags={[empty ? '0 investments' : '4 investments', 'Updated live']}
      />
      {empty ? (
        <Blank title="No reports yet">Reports fill in as you bid, invest and get settled.</Blank>
      ) : (
        <>
          <Stats
            items={[
              ['Portfolio value', '₦2,640,000', '2 active'],
              [
                'Returns earned',
                <span key="r" className="lp-green">
                  ₦34,200
                </span>,
                '1 settled',
              ],
              ['Average rate', '2.85%', 'Across 4 investments'],
            ]}
          />
          <Card title="Investor report">
            {body}
            <div className="lp-foot flex flex-wrap items-center gap-3">
              <span className="mr-auto">Figures come from the investments in this portal.</span>
              <Csv
                title="Investments"
                rows={[
                  ['Invoice', 'principal', 'Financed', 'Rate', 'Return', 'Status'],
                  ...bids
                    .slice(1, 5)
                    .map(([id, name, amount, rate, ret], i) => [
                      id.replace('PO', 'INV'),
                      name,
                      String(numeric(amount)),
                      rate,
                      String(numeric(ret)),
                      ['Active', 'Delivery', 'Overdue', 'Settled'][i]!,
                    ]),
                ]}
              />
              <Modal
                title="Investor report"
                label="Preview PDF"
                footer={
                  <button className="lp-outline" type="button" onClick={() => window.print()}>
                    Print / Save PDF
                  </button>
                }
              >
                <p>Snapshot from the investments in this portal.</p>
                <Table
                  heads={['Report', 'Count', 'Value']}
                  rows={figures.map(([name, count, value]) => [name, count, ngn(value)])}
                />
              </Modal>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
