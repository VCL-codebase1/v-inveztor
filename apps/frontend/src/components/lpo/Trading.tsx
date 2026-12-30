import { OrderDetail } from './OrderDetail';
import { useState } from 'react';
import Link from 'next/link';
import { EmptyState, Avatar, Badge, Bar, Card, Filters, Hero, Modal, Stats, Table } from './Ui';
import { filters, labels, orders, type OrderRow } from './orders';
import { usePreview } from './Shell';

export function OrderTable({
  rows,
  compact = false,
  live = false,
}: {
  rows: OrderRow[];
  compact?: boolean;
  live?: boolean;
}) {
  const { base } = usePreview();
  return (
    <Table
      heads={
        compact
          ? ['Purchase order', 'buyer', 'Amount', 'Status']
          : ['PO number', 'buyer', 'Supplier', 'Order value', 'Delivery due', 'Status']
      }
      rows={rows.map((o) => [
        <Link
          key="number"
          prefetch={false}
          href={
            base +
            '/purchase-orders' +
            (live
              ? '/api?id=' + encodeURIComponent(o.id)
              : '?number=' + encodeURIComponent(o.number))
          }
        >
          <code>{o.number}</code>
        </Link>,
        <span className="whitespace-nowrap" key="buyer">
          <Avatar name={o.buyer} />
          {o.buyer}
        </span>,
        ...(compact ? [] : [o.supplier]),
        <code className="font-semibold" key="amount">
          {o.amount}
        </code>,
        ...(compact ? [] : [<code key="due">{o.due}</code>]),
        <Badge key="status" text={o.status} />,
      ])}
    />
  );
}
export function PurchaseOrders({
  live,
  buyer,
  number,
  next,
}: {
  live?: OrderRow[];
  buyer?: string;
  number?: string;
  next?: string | null;
}) {
  const { statuses, drafts, newOrder, empty, base, approved } = usePreview();
  const [filter, set] = useState('All');
  const all =
    live ??
    (empty ? drafts : [...drafts, ...orders]).map((o) => ({
      ...o,
      status: statuses[o.id] ?? o.status,
    }));
  const selected = !live && number && all.find((o) => o.number === number);
  if (selected) return <OrderDetail key={selected.id} order={selected} />;
  const rows = all.filter(
    (o) =>
      (live || ((!buyer || buyer === o.buyer) && (!number || number === o.number))) &&
      (filter === 'All' || filter === o.status),
  );
  return (
    <>
      <Hero
        title="Your purchase orders"
        description="Track every purchase order from submission through confirmation, funding round and settlement."
        tags={
          live
            ? ['API · current page', live.length + ' orders']
            : [
                all.length + (all.length === 1 ? ' purchase order' : ' purchase orders'),
                empty
                  ? drafts.length
                    ? 'Drafts only'
                    : '₦0 total value'
                  : '₦64,800,000 total value',
              ]
        }
      />
      {!live && (buyer || number) && (
        <Link href={base + '/purchase-orders'}>Clear selection · {buyer || number} ×</Link>
      )}
      {!all.length && !next ? (
        <EmptyState
          title="No purchase orders yet"
          action={
            live ? null : approved.length ? (
              <button className="lp-primary" onClick={newOrder}>
                + New PO application
              </button>
            ) : (
              <Link className="lp-primary" href={base + '/principals'}>
                Add a buyer first
              </Link>
            )
          }
        >
          Purchase order applications you create show here, from draft through funding, execution,
          delivery and settlement.
        </EmptyState>
      ) : (
        <>
          <Filters
            options={live ? ['All', ...Object.values(labels)] : filters}
            value={filter}
            onChange={set}
          />
          <Card
            title={rows.length + ' purchase order' + (rows.length === 1 ? '' : 's')}
            action={
              live ? (
                <Link href="/lpo/purchase-orders">Return to preview</Link>
              ) : (
                <button className="lp-primary" onClick={newOrder}>
                  + New PO application
                </button>
              )
            }
          >
            {rows.length ? (
              <OrderTable rows={rows} live={!!live} />
            ) : (
              <EmptyState
                title="No purchase orders match"
                action={
                  <button className="lp-outline" onClick={() => set('All')}>
                    Clear filters
                  </button>
                }
              >
                Try another status.
              </EmptyState>
            )}
          </Card>
        </>
      )}
      {next && (
        <Link href={'/lpo/purchase-orders/api?cursor=' + encodeURIComponent(next)}>
          Next page →
        </Link>
      )}
    </>
  );
}

export function Principals() {
  const { principals: list, setPrincipals: set, base, empty } = usePreview();
  const add = (
    <Modal
      label={list.length ? '+ Add principal' : '+ Add a buyer'}
      primary
      title="Add a principal"
      submit="Send invitation"
      next={{
        action: 'Check platform',
        title: 'Invite principal',
        fields: (
          <label>
            Email
            <input type="email" name="email" required />
          </label>
        ),
      }}
      save={(d) =>
        set([
          ...list,
          {
            name: String(d.get('name')),
            status: 'Invited',
            note: 'Preview invitation · ' + d.get('email'),
          },
        ])
      }
    >
      <label>
        Company name
        <input name="name" required />
      </label>
      <label>
        CAC registration number (optional)
        <input placeholder="RC 100001" />
      </label>
    </Modal>
  );
  function update(i: number, status: string, note: string) {
    set(list.map((p, j) => (i === j ? { ...p, status, note } : p)));
  }
  return (
    <>
      <Hero
        title="Your principals"
        description="Blue-chip buyers you can raise purchase orders against, each approved by compliance."
        tags={[
          list.length + (empty ? ' buyer' : ' principal') + (list.length === 1 ? '' : 's'),
          list.filter((p) => p.status === 'Approved').length + ' approved',
        ]}
      />
      {!list.length ? (
        <EmptyState
          title="No principals yet"
          action={add}
          foot="They must be blue-chip, with at least 3 successful trades with you."
        >
          Principals are the large companies that owe you money. Add one, and once it is approved
          you can raise purchase orders against it.
        </EmptyState>
      ) : (
        <>
          <div className="lp-tools">
            Only approved, blue-chip buyers can be linked to purchase orders.
            {add}
          </div>
          <Card title="Your principals">
            <Table
              heads={['buyer', 'Status', 'Relationship', '']}
              rows={list.map(({ name, status, note }, i) => [
                <b key="name">
                  <Avatar name={name} />
                  {name}
                </b>,
                <Badge key="badge" text={status} tone={status === 'Approved' ? 'green' : 'blue'} />,
                note,
                <div key="actions" className="flex justify-end gap-2 font-mono">
                  {status === 'Approved' ? (
                    <Link
                      className="lp-outline"
                      href={base + '/purchase-orders?buyer=' + encodeURIComponent(name)}
                    >
                      View purchase orders
                    </Link>
                  ) : (
                    <>
                      {status === 'Invited' && (
                        <button
                          className="lp-outline"
                          onClick={() => update(i, status, 'Invitation renewed (demo)')}
                        >
                          Resend invite
                        </button>
                      )}
                      <button
                        className="lp-outline"
                        onClick={() =>
                          status === 'Invited'
                            ? update(i, 'Under review', 'KYC submitted · compliance reviewing')
                            : update(i, 'Approved', 'Active · 0 trades')
                        }
                      >
                        Advance (demo)
                      </button>
                    </>
                  )}
                </div>,
              ])}
            />
          </Card>
        </>
      )}
    </>
  );
}

export function Financing() {
  const { empty, base } = usePreview();
  return (
    <>
      <Hero
        title="Active financing"
        description="What you've been advanced, and how close each purchase order is to maturity."
        tags={['80% financing level', 'Funds within 6 hours']}
      />
      {empty ? (
        <EmptyState
          title="No active financing"
          action={
            <Link className="lp-primary" href={base + '/bidding'}>
              Go to bidding
            </Link>
          }
        >
          Once you pick a winning bid, the money you are advanced and its progress to maturity show
          here.
        </EmptyState>
      ) : (
        <>
          <Stats
            items={[
              ['Total financed', '₦2,640,000', '2 live financings'],
              [
                'Next maturity',
                <span className="text-[19px]" key="date">
                  08/10/2026
                </span>,
                'PO-0036',
              ],
            ]}
          />
          {[orders[5]!, orders[8]!].map((o, i) => (
            <Card
              key={o.id}
              title={o.number + ' · ' + o.buyer}
              action={
                <Link href={'/lpo/purchase-orders?number=' + o.number}>View purchase order →</Link>
              }
            >
              <div className="lp-fields">
                <div>
                  <small>Financed</small>
                  <code>{i ? '₦960,000' : '₦1,680,000'}</code>
                </div>
                <div>
                  <small>Matures</small>
                  <code>{o.due}</code>
                </div>
                <div>
                  <small>Status</small>
                  <Badge text={o.status} />
                </div>
              </div>
              <div className="px-5 pb-5">
                <small>Tenure progress</small>
                <Bar percent={i ? 20 : 70} />
              </div>
            </Card>
          ))}
        </>
      )}{' '}
    </>
  );
}

export function Bidding() {
  const { empty, base } = usePreview();
  return (
    <>
      <Hero
        title="Funding rounds"
        description="See every bid in real time and choose your winner when bidding closes."
        tags={
          empty
            ? ['0 funding rounds', '0 awaiting decision']
            : ['2 funding rounds', '1 awaiting decision']
        }
      />
      {empty ? (
        <EmptyState
          title="No funding rounds yet"
          action={
            <Link className="lp-primary" href={base + '/purchase-orders'}>
              View your purchase orders
            </Link>
          }
        >
          When an approved purchase order is listed, financiers bid with the amount they commit and
          the financing cost they want. Bids are ranked automatically.
        </EmptyState>
      ) : (
        <>
          {[orders[2]!, orders[3]!].map((o, i) => (
            <Card key={o.id} title={o.number + ' · ' + o.amount + ' requested · ' + o.buyer}>
              <div className="flex justify-between px-5 py-[13px] text-[12px] text-[#ec354d]">
                {i ? (
                  <>
                    <span>Awarded · funding due within 6 hours</span>
                    <Badge text="Awarded" />
                  </>
                ) : (
                  <span>
                    <span className="text-[#12a56d]">Closes in </span>04:12:30
                  </span>
                )}
              </div>
              {(i ? [2.5, 2.5, 2.7, 2.85, 2.85] : [2.4, 2.6, 2.85]).map((rate, j) => {
                const name = 'Financier ' + 'ABCDEFGH'[j + i * 3];
                return (
                  <div key={name} className="lp-row lp-bid" data-winner={!!i && !j}>
                    <span className="grid size-[26px] place-items-center rounded-full bg-[#edf2fa] text-xs font-semibold">
                      {j + 1}
                    </span>
                    <Avatar name={name} />
                    <div className="mr-auto">
                      <b>{name}</b>
                      <small>
                        {!j && 'Lowest financing cost'}
                        {i === 1 && j !== 2 && ' · tied, earliest bid ranks first'}
                      </small>
                    </div>
                    <div className="text-right">
                      <code>{rate}%</code>
                      <small>
                        commits ₦
                        {
                          (i
                            ? ['2,560,000', '2,550,000', '2,500,000', '2,450,000', '2,400,000']
                            : ['1,440,000', '1,440,000', '1,380,000'])[j]
                        }
                      </small>
                    </div>
                  </div>
                );
              })}
              <div className="lp-foot">
                {i ? (
                  'Waiting for the winner’s funds to be confirmed by the payment partner.'
                ) : (
                  <span className="text-[#12a56d]">Bidding is open.</span>
                )}
              </div>
            </Card>
          ))}
          <Card title="How funding works">
            <div className="lp-foot">
              Each financier bids with an amount they commit and a financing cost. The lowest
              eligible financing cost wins, with ties going to the earliest accepted bid. The winner
              funds within 6 hours. If funding is not received, the next ranked bid is offered, and
              you decide if its terms are less favourable.
            </div>
          </Card>
        </>
      )}
    </>
  );
}
