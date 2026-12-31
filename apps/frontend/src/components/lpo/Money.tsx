import { WalletActions } from './Actions';
import Link from 'next/link';
import { useState } from 'react';
import { usePreview } from './Shell';
import { Modal, EmptyState, Badge, Bar, Card, Filters, Hero, Row, Stats, Table } from './Ui';
import { money, orders } from './orders';

type Movement = [string, string, string, string];
const movements: Movement[] = [
  [
    '02/10/2026',
    'Disbursement · PO-0043 · net of fee and financing cost',
    '+₦1,883,070',
    'Succeeded',
  ],
  ['30/09/2026', 'Withdrawal to Access Bank (failed)', '-₦750,000', 'Failed'],
  ['28/09/2026', 'Withdrawal to Access Bank', '-₦500,000', 'Succeeded'],
  ['25/09/2026', 'Disbursement · PO-0036', '+₦1,680,000', 'Succeeded'],
  ['20/09/2026', 'Settlement · PO-0029', '+₦1,500,000', 'Succeeded'],
];
function CopyCsv({ csv }: { csv: string }) {
  const [label, set] = useState('Copy CSV');
  return (
    <button
      type="button"
      className="lp-primary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(csv);
          set('Copied');
        } catch {
          set('Select and copy manually');
        }
      }}
    >
      {label}
    </button>
  );
}
export function Csv({ rows, title = 'Transactions' }: { rows: string[][]; title?: string }) {
  const csv = rows
    .map((row) => row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  return (
    <Modal
      title={title + ' · CSV'}
      label="Export CSV"
      cancel="Close"
      footer={<CopyCsv csv={csv} />}
    >
      <p>{rows.length - 1} rows. Copy it into a spreadsheet.</p>
      <textarea
        aria-label="CSV"
        readOnly
        className="h-[148px] font-mono! text-xs!"
        value={csv}
        onFocus={(e) => e.target.select()}
      />
      <a
        className="underline"
        href={'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv)}
        download="lpo.csv"
      >
        Download CSV
      </a>
    </Modal>
  );
}
export function Wallet() {
  const { empty, base } = usePreview();
  return (
    <>
      <Hero
        title="Accounts & wallet"
        description="Your three platform accounts and everything moving between them."
        tags={['3 accounts', empty ? '₦0 withdrawable' : '₦2,750,000 withdrawable']}
      />
      <Stats
        items={[
          ['Principal Account', '₦0', 'Where buyer repayments land'],
          [
            'Master Account',
            '₦0',
            "Held with the platform's partner bank, moves funds between accounts",
          ],
          [
            'Operational Account',
            empty ? '₦0' : '₦2,750,000',
            'Available to withdraw · Access Bank ••6789',
            empty ? (
              <small key="none" className="mt-2 block">
                Nothing to withdraw yet
              </small>
            ) : (
              <WalletActions key="wallet" />
            ),
          ],
        ]}
      />
      <Card
        title="Recent movements"
        action={<Link href={base + '/transactions'}>All transactions →</Link>}
      >
        {empty ? (
          <p className="lp-none">No movements yet. Money in and out shows here.</p>
        ) : (
          movements.slice(0, 4).map(([date, description, amount, status]) => (
            <Row
              key={date}
              title={description + (amount === '-₦500,000' ? ' (succeeded)' : '')}
              action={<code className={status === 'Failed' ? 'lp-red' : 'lp-green'}>{amount}</code>}
            >
              {date}
            </Row>
          ))
        )}
      </Card>
    </>
  );
}
const disbursements = movements.filter(([, description]) =>
  description.startsWith('Disbursement ·'),
);
const tabs = ['All transactions', 'Disbursements ' + disbursements.length, 'Collections overdue'];
export function Transactions({ collections }: { collections: boolean }) {
  const { empty, base } = usePreview();
  const [tab, set] = useState(
    collections ? (empty ? 'Collections' : 'Collections overdue') : 'All transactions',
  );
  const heads = ['Date', 'Description', 'Amount', 'Status'];
  const rows: Movement[] =
    tab === tabs[2]
      ? [['25/09/2026', 'Delta Logistics · PO-0031', '₦1,200,000', 'Overdue']]
      : tab === tabs[1]
        ? disbursements
        : movements;
  return (
    <>
      <Hero
        title="Transactions"
        description="Money in and out, payouts to you, and what buyers owe you, all in one place."
        tags={[empty ? '0 entries' : '5 entries', 'Fully reconciled']}
      />
      <Filters
        options={empty ? ['All transactions', 'Disbursements', 'Collections'] : tabs}
        value={tab}
        onChange={set}
      />
      {empty ? (
        <EmptyState
          title="No transactions yet"
          action={
            <Link className="lp-primary" href={base + '/wallet'}>
              Go to accounts
            </Link>
          }
        >
          Every payout, withdrawal and fee shows here, with its status.
        </EmptyState>
      ) : (
        <>
          <Stats
            items={[
              [
                'Money in',
                <span key="in" className="lp-green">
                  ₦5,063,070
                </span>,
                <Bar key="in" percent={100} />,
              ],
              ['Money out', '₦500,000', <Bar key="out" percent={9.88} />],
            ]}
          />
          <Card
            title={tab}
            action={
              <Csv
                rows={[
                  heads,
                  ...rows.map(([date, desc, value, status]) => [
                    date,
                    desc,
                    value.replace(/[₦,+]/g, ''),
                    status,
                  ]),
                ]}
              />
            }
          >
            <Table
              heads={heads}
              rows={rows.map(([date, description, amount, status]) => [
                <code key="date">{date}</code>,
                description,
                <code
                  key="amount"
                  className={
                    status === 'Failed'
                      ? 'line-through text-[#8998af]'
                      : amount.startsWith('+')
                        ? 'lp-green'
                        : ''
                  }
                >
                  {amount}
                </code>,
                <Badge key="status" text={status} />,
              ])}
            />
          </Card>
        </>
      )}{' '}
    </>
  );
}
const figures: [string, string, string][] = [
  ['Submitted purchase orders', '10', '64800000'],
  ['Approved purchase orders', '6', '59050000'],
  ['Funded purchase orders', '3', '4800000'],
  ['Outstanding financing', '2', '2640000'],
  ['Collections received', '1', '1500000'],
];
export function Reports() {
  const { empty, base } = usePreview();
  return (
    <>
      <Hero
        title="Reports"
        description="Submitted, approved, funded and outstanding purchase orders, plus what has been collected."
        tags={[empty ? '0 purchase orders' : '10 purchase orders', 'Updated live']}
      />
      {empty ? (
        <EmptyState
          title="No reports yet"
          action={
            <Link className="lp-primary" href={base + '/purchase-orders'}>
              Go to purchase orders
            </Link>
          }
        >
          Reports fill in as you submit purchase orders, get financed and collect payments.
        </EmptyState>
      ) : (
        <>
          <Stats
            items={[
              ['Outstanding financing', '₦2,640,000', '2 purchase orders'],
              ['Collected', '₦1,500,000', '1 purchase orders paid'],
              ['Late fees accrued', '₦8,280', '1 overdue'],
            ]}
          />
          <Card title="Business report">
            <div className="px-5 pt-1 pb-[14px]">
              {figures.map(([name, count, value]) => (
                <div className="lp-figure" key={name}>
                  <div className="flex">
                    <b className="mr-auto">{name}</b>
                    <code>{count}</code>
                    <code className="w-[160px] text-right">{money(value)}</code>
                  </div>
                  <Bar percent={Number(value) / 648000} />
                </div>
              ))}
            </div>
            <div className="lp-foot flex flex-wrap items-center gap-3">
              <span className="mr-auto">Figures come from the purchase orders in this portal.</span>
              <Csv
                title="Purchase order report"
                rows={[
                  ['PO number', 'Buyer', 'Supplier', 'NGN', 'Delivery due', 'Status'],
                  ...orders.map((o) => [
                    o.number,
                    o.buyer,
                    o.supplier,
                    o.amount.replace(/[₦,]/g, ''),
                    o.due,
                    o.status,
                  ]),
                ]}
              />
              <Modal
                label="Preview PDF"
                title="Business report"
                footer={
                  <button className="lp-outline" type="button" onClick={() => window.print()}>
                    Print
                  </button>
                }
              >
                <p>Snapshot from the purchase orders in this portal.</p>
                <Table
                  heads={['Report', 'Count', 'Value']}
                  rows={figures.map(([name, count, value]) => [name, count, money(value)])}
                />
              </Modal>
            </div>
          </Card>
        </>
      )}{' '}
    </>
  );
}
