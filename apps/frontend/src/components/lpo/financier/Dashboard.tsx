import Link from 'next/link';
import { Trend } from '../Dashboard';
import { WalletActions } from '../Actions';
import { Card, Row, Avatar, Badge } from '../Ui';
import { opportunities, Opportunity } from './Market';
const root = '/lpo/financier/';
export function Dashboard() {
  return (
    <>
      <div className="lp-alert">
        <b>PO-0031 is 7 days overdue</b>
        <span className="flex-[1_1_300px]">
          Delta Logistics has not paid. After the 5 working day grace period you earn a daily
          accrual. Settlement follows once it is paid.
        </span>
        <Link href={root + 'portfolio'}>View investment →</Link>
      </div>
      <section className="lp-summary">
        <aside className="fi-actions">
          <WalletActions financier />
        </aside>
        Wallet balance<h2>₦12,500,000</h2>
        <p>Available ₦9,800,000 · Committed to bids ₦2,700,000</p>
        <div>
          {[
            ['2', 'Active investments'],
            ['₦2,640,000', 'Invested'],
            ['₦75,240', 'Expected returns'],
            ['1', 'Live bids'],
          ].map(([n, label]) => (
            <span key={label}>
              <code>{n}</code>
              {label}
            </span>
          ))}
        </div>
      </section>
      <div className="lp-charts">
        <Card title="Invested capital" action={<code>₦2.6M</code>}>
          <div className="px-5 pb-5">
            <Trend investor />
          </div>
        </Card>
        <Card title="Portfolio mix">
          <div className="lp-mix">
            <div className="lp-ring">
              <span>
                <code>3</code>investments
              </span>
            </div>
            <div className="grow">
              {['Active', 'Overdue', 'Settled', 'Awaiting funding'].map((label, i) => (
                <div key={label} className="flex items-center gap-2">
                  <span
                    className="size-[9px] rounded-[3px]"
                    style={{ background: ['#11aa91', '#e43950', '#13a569', '#c57a08'][i] }}
                  />
                  {label}
                  <code className="ml-auto">{i === 3 ? 0 : 1}</code>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
      <div className="lp-lower">
        <div>
          <Card
            title="Funding rounds you are in"
            action={<Link href={root + 'bids'}>My bids →</Link>}
          >
            <Row
              title={<code>PO-0041 · ₦1,800,000 · owed by Delta Logistics</code>}
              action={<Badge text="Live" />}
            >
              Your bid 2.6% · ₦1,440,000 · rank 2 of 3 · Closes in 04:12:30
            </Row>
          </Card>
          <Card
            title="New opportunities"
            action={<Link href={root + 'opportunities'}>View all →</Link>}
          >
            {opportunities.slice(2).map((o) => (
              <div className="lp-row" key={o[0]}>
                <Avatar name={o[1]} />
                <div className="mr-auto">
                  <strong>
                    <code>
                      {o[0]} · {o[4]} financeable
                    </code>
                  </strong>
                  <small>
                    {o[1]} · {o[5]} days · up to {o[6]} · Opens for bids in {o[8]}
                  </small>
                </div>
                <Opportunity item={o} view />
              </div>
            ))}
          </Card>
        </div>
        <div>
          <Card title="Required actions">
            {[
              [
                'documents',
                'Accept the amended Investor Funding Agreement',
                'Needed to keep bidding',
              ],
              [
                'wallet',
                'PO-0045 needs ₦75,000,000 in your wallet',
                '1.5× the purchase order value to bid',
              ],
              [
                'opportunities',
                'PO-0043 opens for bids in 2 hours',
                'Keep ₦3,675,000 available in your wallet',
              ],
            ].map(([page, title, note]) => (
              <Link key={page} href={root + page}>
                <Row title={title}>{note}</Row>
              </Link>
            ))}
          </Card>
          <Card title="Upcoming settlements">
            <Row title={<code>PO-0031 · ₦987,360</code>}>Overdue · 7 days late</Row>
            <Row title={<code>PO-0036 · ₦1,727,880</code>}>Matures in 6 days</Row>
          </Card>
        </div>
      </div>
    </>
  );
}
