import Link from 'next/link';
import { useState } from 'react';
import { WalletActions } from '../Actions';
import { Hero, Card, Stats, Row, Badge, Bar, Filters, Modal, Table } from '../Ui';
import { Csv } from '../Money';
import { Lifecycle } from './Market';
const movements = [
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
export function Wallet() {
  return (
    <>
      <Hero
        title="Wallet"
        description="Your Master Account, the money you can bid with, and how it moves."
        tags={['₦9,800,000 available', '₦2,700,000 committed']}
      />
      <Stats
        items={[
          [
            'Wallet (Master Account)',
            '₦12,500,000',
            'Available ₦9,800,000',
            <WalletActions key="wallet" financier />,
          ],
          ['Committed to bids', '₦2,700,000', '1 active bid'],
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
        <Row
          title={<code>PO-0041 · ₦2,700,000 committed</code>}
          action={<Badge text="Pending funds" />}
        >
          Delta Logistics · bid ₦1,440,000 at 2.6% · released if you lose or withdraw
        </Row>
      </Card>
      <Card
        title="Recent movements"
        action={<Link href="/lpo/financier/transactions">All transactions →</Link>}
      >
        {movements.slice(0, 4).map(([date, title, amount, status]) => (
          <Row key={date} title={title} action={<Amount amount={amount} status={status} />}>
            {date} · {status === 'Succeeded' ? 'Successful' : status}
          </Row>
        ))}
      </Card>
      <Lifecycle wallet />
    </>
  );
}
const settlements = movements.filter(([, name]) => name.startsWith('Settlement'));
const funding = movements.filter(([, name]) => !name.startsWith('Settlement'));
const heads = ['Date', 'Description', 'Amount', 'Status'];
export function Transactions() {
  const [tab, set] = useState('All transactions');
  const rows =
    tab === 'All transactions' ? movements : tab.startsWith('Funding') ? funding : settlements;
  return (
    <>
      <Hero
        title="Transactions"
        description="Money in and out, funding of your wins, and settlements."
        tags={['7 entries', 'Fully reconciled']}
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
      <Card
        title={tab.replace(/ \d$/, '')}
        action={<Csv rows={[heads, ...rows.map((r) => [...r])]} />}
      >
        <Table
          heads={heads}
          rows={rows.map(([date, title, amount, status]) => [
            <code key="date">{date}</code>,
            title,
            <Amount key="amount" amount={amount} status={status} />,
            <Badge key="status" text={status} />,
          ])}
        />
      </Card>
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
        tags={['4 investments', 'Updated live']}
      />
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
            title="Investor report"
            rows={[['Measure', 'Count', 'NGN'], ...figures.map((r) => r.map(String))]}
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
            {body}
          </Modal>
        </div>
      </Card>
    </>
  );
}
