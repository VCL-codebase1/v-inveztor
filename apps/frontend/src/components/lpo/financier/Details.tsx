import Link from 'next/link';
import { notFound } from 'next/navigation';
import { useState, useEffect, type ReactNode } from 'react';
import { Avatar, Badge, Card, Filters, Modal, ProgressSteps, Row, Stats, Table } from '../Ui';
import { usePreview } from '../Shell';
import { bids, opportunities } from './Market';
import { ngn, numeric, earnings } from './model';
import { TopUp } from './TopUp';
function Facts({ items, wide = false }: { items: Record<string, ReactNode>; wide?: boolean }) {
  return (
    <dl className={'fi-facts ' + (wide ? 'fi-full' : '')}>
      {Object.entries(items).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
const stages = [
  'Bid won',
  'Funded',
  'Disbursed',
  'Execution in progress',
  'Delivery and acceptance',
  'Principal paid',
  'Settlement',
  'Completed',
];
const investments = [
  ['PO-0036', 3, 'Execution in progress', '12/09', '08/10'],
  ['PO-0033', 4, 'Delivery and acceptance', '14/09', '13/10'],
  ['PO-0031', 5, 'Confirmed · overdue', '20/08', '25/09'],
  ['PO-0029', 8, 'Settled', '03/08', '01/09'],
] as const;
export function Investment({ id }: { id: string }) {
  const item = investments.find((r) => r[0] === id),
    bid = bids.find((b) => b[0] === id);
  if (!item || !bid) notFound();
  const [, step, status, start, end] = item,
    [, buyer, amount, rate, profit] = bid;
  const overdue = step === 5,
    done = step === 8;
  return (
    <>
      <Link href="/lpo/financier/portfolio">← Portfolio</Link>
      <Stats
        items={[
          [id, amount, 'financed · owed by ' + buyer],
          [
            'Status',
            <Badge key="status" text={status} tone={done ? 'green' : overdue ? 'red' : 'blue'} />,
            done ? 'Paid out to wallet' : overdue ? '7 days overdue' : 'Matures ' + end + '/2026',
          ],
        ]}
      />
      <section className="fi-life fi-timeline">
        <h3>Investment timeline</h3>
        <ProgressSteps labels={stages} completed={step} />
      </section>
      <Card title="Execution and delivery">
        <Table
          heads={['Stage', 'Status']}
          rows={[
            'Materials procured',
            'Execution in progress',
            'Delivery to the buyer',
            'Buyer acceptance',
          ].map((name, i) => {
            const text =
              step === 3 && i > 0
                ? i === 1
                  ? 'In progress · 62%'
                  : 'Pending'
                : i === 3
                  ? done
                    ? 'Accepted'
                    : 'Awaiting buyer'
                  : 'Done';
            return [
              name,
              <Badge
                key="s"
                text={text}
                tone={
                  ['Done', 'Accepted'].includes(text)
                    ? 'green'
                    : text.includes('progress')
                      ? 'blue'
                      : 'amber'
                }
              />,
            ];
          })}
        />
        <div className="lp-foot">
          The vendor uploads milestone evidence and the platform approves it before each release.
          Payments go directly to the verified supplier where required. You are repaid when the
          buyer pays after accepting delivery.
        </div>
      </Card>
      <Card title="Financials">
        <Facts
          wide
          items={{
            'Purchase order value': ngn(numeric(amount) * 1.25),
            'You financed': amount,
            'Your rate': rate,
            Return: <span className="lp-green">+ {profit}</span>,
            ...(overdue ? { 'Late accrual': '+ ₦1,824' } : {}),
            'Expected settlement': ngn(numeric(amount) + numeric(profit) + (overdue ? 1824 : 0)),
            'Funded on': start + '/2026',
            Matures: end + '/2026',
          }}
        />
        {overdue && (
          <div className="lp-foot">
            7 days overdue · 0.095% daily after 5 working days. How this interacts with the 0.475%
            charge is unconfirmed.
          </div>
        )}
        <Row
          title="Settlement"
          action={
            <Link className="lp-outline" href="/lpo/financier/disputes">
              Raise a dispute
            </Link>
          }
        >
          Paid within 24 hours of the buyer paying and reconciliation.
        </Row>
      </Card>
    </>
  );
}
type Order = (typeof opportunities)[number];
type Entry = [string, number, number];
const closed: Entry[] = [
  ['D', 2.5, 2560000],
  ['E', 2.5, 2560000],
  ['F', 2.7, 2500000],
  ['G', 2.85, 2450000],
  ['H', 2.85, 2400000],
];
function rank(rows: Entry[]) {
  return rows.sort((a, b) => a[1] - b[1] || b[2] - a[2]);
}
function BidForm({
  item,
  rows,
  maturity,
  live,
}: {
  item: Order;
  rows: Entry[];
  maturity: string;
  live: boolean;
}) {
  const [id, buyer, , value, amount, , cap] = item;
  const { wallet } = usePreview();
  const old = wallet.active[id],
    max = numeric(amount),
    hold = numeric(value) * 1.5;
  const [mode, select] = useState('Everything'),
    [percent, adjust] = useState(100),
    [custom, change] = useState(''),
    [input, set] = useState('');
  const rate = Number(input),
    sum =
      mode === 'Everything'
        ? max
        : mode === 'A percentage'
          ? (max * percent) / 100
          : Number(custom);
  const profit = earnings(sum, rate),
    best = rows[0]?.[1] ?? parseFloat(cap);
  const error =
    !Number.isInteger(sum) || sum < 500000 || sum > Math.min(max, 100000000)
      ? 'Choose an amount between ₦500,000 and ' + amount
      : !(rate > 0 && rate <= parseFloat(cap))
        ? 'Your rate must be above 0% and up to ' + cap + '.'
        : old && rate >= old.rate && !(rate === old.rate && sum > old.amount)
          ? 'Lower your rate or offer more at the same rate.'
          : '';
  const enough = wallet.available + (old?.hold ?? 0) >= hold;
  const share =
    ((sum / max) * 100).toFixed(1) +
    '% of the financeable amount · ' +
    ((sum / numeric(value)) * 100).toFixed(1) +
    '% of the purchase order';
  const label = old ? 'Place a better bid' : 'Place bid';
  return (
    <Card title={old ? label : 'Place your bid'}>
      <div className="fi-bid">
        <b>How much of this purchase order do you want to finance?</b>
        <Filters
          value={mode}
          onChange={select}
          options={['Everything', 'A percentage', 'A specific amount']}
        />
        {mode === 'A percentage' ? (
          <>
            <input
              aria-label="Percentage"
              type="range"
              value={percent}
              min={1}
              max={100}
              onChange={(e) => adjust(Number(e.target.value))}
            />
            <div>
              {[25, 50, 75, 100].map((p) => (
                <button key={p} className="lp-outline" onClick={() => adjust(p)}>
                  {p}%
                </button>
              ))}
            </div>
          </>
        ) : mode === 'Everything' ? (
          <p>You finance the whole financeable amount, {amount} (80% of the purchase order).</p>
        ) : (
          <label>
            Amount (₦)
            <input type="number" value={custom} onChange={(e) => change(e.target.value)} />
          </label>
        )}
        <label>
          Your rate (%, up to {cap})
          <input
            type="number"
            step=".01"
            placeholder="2.55"
            value={input}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {live && rows.length > 0 && (
          <div>
            <button
              className="lp-outline"
              onClick={() => set(String(Math.max(0.01, Math.round(best * 100 - 10) / 100)))}
            >
              Beat the best bid
            </button>
          </div>
        )}
        <p>
          {ngn(sum)} · {share}
        </p>
        <section>
          {Object.entries({
            'Your bid': ngn(sum),
            ['Return at ' + rate + '%']: '+ ' + ngn(profit),
            'Expected settlement': ngn(sum + profit),
            'Committed in your wallet': ngn(hold),
          }).map(([name, val]) => (
            <div key={name} className="flex justify-between">
              <span>{name}</span>
              <code>{val}</code>
            </div>
          ))}
        </section>
        {error && <span className="text-red-500">{error}</span>}
        <div>
          {!enough ? (
            <TopUp label="Top up" />
          ) : (
            <Modal
              primary
              disabled={!!error}
              label={label}
              title={old ? 'Confirm your better bid' : 'Confirm your bid'}
              submit={label}
              save={() => {
                const sorted = rank([...rows.filter((r) => r[0] !== 'B'), ['B', rate, sum]]);
                wallet.place(id, {
                  amount: sum,
                  rate,
                  hold,
                  rank: sorted.findIndex((r) => r[0] === 'B') + 1 + ' of ' + sorted.length,
                });
              }}
            >
              <Facts
                items={{
                  'Purchase order': id,
                  buyer,
                  'You finance': ngn(sum),
                  'Your share': share,
                  'Your rate': rate + '%',
                  'Expected return': ngn(profit),
                  'Expected settlement': ngn(sum + profit),
                  Matures: maturity,
                  'Committed in wallet': ngn(hold),
                }}
              />
              <p className="lp-box">
                This becomes your current bid. If you win, your wallet is debited and the vendor is
                credited within 6 hours.
              </p>
              <label>
                <input type="checkbox" required /> I understand my bids are binding and cannot be
                withdrawn.
              </label>
            </Modal>
          )}
        </div>
        <small>
          {live ? 'You can bid again while funding is open. ' : 'A submitted bid is final. '}You
          need {ngn(hold)} available (1.5× the purchase order). It stays committed while your bid is
          active.
        </small>
      </div>
    </Card>
  );
}
export function OpportunityDetail({ id, live }: { id: string; live: boolean }) {
  const { base, wallet } = usePreview();
  const item = opportunities.find((o) => o[0] === id);
  const bid = wallet.active[id];
  const [opened, open] = useState(!!bid),
    [ended, close] = useState(false),
    [auto, setAuto] = useState(false),
    [rival, simulate] = useState(2.4),
    [dynamic, toggle] = useState(live);
  useEffect(() => {
    if (!auto || !dynamic || ended) return;
    const timer = setInterval(
      () =>
        simulate((current) =>
          Math.max(0.01, Math.round(Math.min(current, bid?.rate ?? current) * 100 - 5) / 100),
        ),
      5000,
    );
    return () => clearInterval(timer);
  }, [auto, dynamic, ended, bid]);
  if (!item) notFound();
  const [, buyer, tier, value, amount, days, cap, phase, time] = item;
  const upcoming = phase === 'Upcoming' && !opened,
    finished = phase === 'Closed' || ended;
  const hold = numeric(value) * 1.5,
    max = numeric(amount);
  const industry = buyer.startsWith('ABC')
    ? 'Distribution'
    : buyer.startsWith('Unity')
      ? 'Telecommunications'
      : buyer.startsWith('Crown')
        ? 'Manufacturing'
        : 'Logistics';
  const maturity = new Date(Date.UTC(2026, 9, 2 + days)).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
  });
  const rows: Entry[] =
    phase === 'Closed'
      ? [...closed]
      : id === 'PO-0041'
        ? [
            ['A', rival, max],
            ['C', 2.85, 1380000],
          ]
        : [];
  if (bid) rows.push(['B', bid.rate, bid.amount]);
  rank(rows);
  const position = rows.findIndex((r) => r[0] === 'B') + 1;
  const best = rows[0]?.[1];
  const ranking = rows.map(([name, rate, sum], i) => (
    <div className="lp-row" key={name} style={{ background: name === 'B' ? '#e1f7ed' : undefined }}>
      <span className="rounded-full bg-slate-100 grid place-items-center size-[26px]">{i + 1}</span>
      <Avatar name={name === 'B' ? 'You !' : 'Financier ' + name} />
      <div className="mr-auto">
        <strong>{name === 'B' ? 'You (Financier B)' : 'Financier ' + name}</strong>
        <small>
          {rate === best
            ? rows[1]?.[1] === best
              ? 'Tied lowest rate'
              : dynamic
                ? 'Best rate'
                : 'Lowest rate'
            : ''}
        </small>
      </div>
      <div className="text-right">
        <code>{rate}%</code>
        <small>bid {ngn(sum)}</small>
      </div>
    </div>
  ));
  return (
    <>
      <Link href={base + '/opportunities'}>← All opportunities</Link>
      <Stats
        items={[
          [id + ' · ' + tier, value, 'owed by ' + buyer],
          ['You would finance (80%)', amount, 'Bid up to this amount'],
          ['Return rate cap', cap, days + '-day tenor · matures ' + maturity],
        ]}
      />
      <div className="lp-lower">
        <div>
          {upcoming ? (
            <Card title="Bidding opens soon">
              <Row title={'Opens for bids in ' + time}>
                You can only bid while bidding is live.{' '}
                {dynamic
                  ? 'You can improve your bid while funding is open.'
                  : 'A submitted bid is final.'}
              </Row>
              <Row
                title="Get ready"
                action={
                  wallet.available >= hold ? (
                    <Badge text="Ready" tone="green" />
                  ) : (
                    <TopUp label="Top up" />
                  )
                }
              >
                You need {ngn(hold)} available in your wallet. You have {ngn(wallet.available)}.
              </Row>
            </Card>
          ) : (
            <>
              {dynamic && !finished ? (
                <Card
                  title={
                    <>
                      <span className="text-red-500">●</span> Funding open · closes in{' '}
                      <code>{time}</code>
                    </>
                  }
                >
                  {best && (
                    <p className="px-5 py-3">
                      <b className="text-red-500">
                        {position ? 'You are #' + position + '. ' : ''}
                      </b>
                      The best rate is {best}%. Go below it, or match it with a larger amount, to
                      lead.
                    </p>
                  )}
                  {ranking}
                </Card>
              ) : (
                <>
                  {finished ? (
                    <Card title="Bidding closed">
                      <Row
                        title={
                          bid ? 'Your bid is locked' : 'You did not bid on this purchase order'
                        }
                      >
                        Waiting for the vendor to choose a winner.
                      </Row>
                    </Card>
                  ) : (
                    bid && (
                      <Card title="Your bid is locked">
                        <Row
                          title={
                            <code>
                              {ngn(bid.amount)} at {bid.rate}%
                            </code>
                          }
                          action={<Badge text="Pending funds" />}
                        >
                          Rank {position} of {rows.length} · Closes in {time}. A submitted bid is
                          final. It cannot be changed or withdrawn.
                        </Row>
                        <Facts
                          wide
                          items={{
                            'Expected return': ngn(earnings(bid.amount, bid.rate)),
                            'Expected settlement': ngn(bid.amount + earnings(bid.amount, bid.rate)),
                            'Funds committed': ngn(hold),
                          }}
                        />
                      </Card>
                    )
                  )}
                  {!!rows.length && (
                    <Card title="Ranking · every financier can see every rate">
                      {ranking}
                      <div className="lp-foot">
                        The vendor chooses the winner. Ties are decided by the vendor.
                      </div>
                    </Card>
                  )}
                </>
              )}
              {!finished && (dynamic || !bid) && (
                <BidForm item={item} rows={rows} maturity={maturity} live={dynamic} />
              )}
            </>
          )}
          {!finished && (
            <div className="flex flex-wrap gap-2 items-center text-xs text-slate-500">
              Design preview
              <button className="lp-outline" onClick={() => toggle(!dynamic)}>
                {dynamic ? 'Single bid' : 'Live funding'}
              </button>
              {upcoming ? (
                <button className="lp-outline" onClick={() => open(true)}>
                  Open bidding
                </button>
              ) : (
                dynamic && (
                  <>
                    {id === 'PO-0041' && (
                      <>
                        <label>
                          <input
                            type="checkbox"
                            checked={auto}
                            onChange={(e) => setAuto(e.target.checked)}
                          />{' '}
                          Auto rivals
                        </label>
                        <button
                          className="lp-outline"
                          onClick={() =>
                            simulate(
                              Math.max(
                                0.01,
                                Math.round(Math.min(best ?? rival, rival) * 100 - 5) / 100,
                              ),
                            )
                          }
                        >
                          Simulate a rival bid
                        </button>
                      </>
                    )}
                    <button className="lp-outline" onClick={() => close(true)}>
                      Close bidding
                    </button>
                  </>
                )
              )}
            </div>
          )}
        </div>
        <div>
          <Card title="Purchase order information">
            <Facts
              items={{
                'Order value': value,
                'Financing amount': amount,
                'Financing percentage': '80%',
                Tenure: days + ' days',
                'Maturity date': maturity,
                'Expected return': 'up to ' + cap + ' · ' + ngn(earnings(max, parseFloat(cap))),
                'Bidding format': dynamic
                  ? 'Funding open: watch rivals and bid again'
                  : 'Single bid: one final bid',
                'Funding status': finished ? 'Closed' : upcoming ? 'Not open yet' : 'Open',
                'Remaining available': amount,
              }}
            />
          </Card>
          <Card title="Opportunity disclosure · version 1">
            <Facts
              items={{
                'Buyer risk grade': 'AA',
                'Vendor risk grade': 'A',
                Industry: industry,
                'PO value': value,
                'Requested financing': amount,
                Tenor: days + ' days',
                Security: 'Assignment of PO proceeds',
                Recourse: 'Recourse to the vendor',
                Disbursement: 'Direct to the verified supplier',
                'Funding deadline': '6 hours after award',
              }}
            />
            <div className="lp-foot">
              Bidders commit an amount and a financing cost. Documents are visible to authorised
              financiers only.
            </div>
          </Card>
          <Card title="buyer and vendor">
            <Row title={buyer} action={<Badge text="Verified" />}>
              Blue-chip · approved {industry === 'Distribution' ? '02 Jun' : '14 Mar'} 2026 ·
              purchase order confirmed 100%
            </Row>
            <Row title={industry === 'Telecommunications' ? 'Vendor V-0231' : 'Vendor V-0418'}>
              {industry} · name stays private until funding
            </Row>
          </Card>
          <Card title="Fees and rules">
            <div className="lp-foot leading-5!">
              Platform fee on your side: not yet defined
              <br />
              Delayed funding fee: 0.5% one-off, then 0.095% hourly, if funds are not released 6
              hours after bidding closes
              <br />
              Settlement: within 24 hours of the buyer paying
              <br />
              Bid limits: ₦500,000 to ₦100,000,000
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
