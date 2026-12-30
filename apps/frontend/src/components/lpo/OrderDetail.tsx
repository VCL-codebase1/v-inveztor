import { splitPreview } from './previewAmounts';
import Link from 'next/link';
import { useState } from 'react';
import { Badge, Card, Modal, ProgressSteps, Row, Stats, Table } from './Ui';
import { Pin } from './Actions';
import { money, type OrderRow } from './orders';
import { usePreview } from './Shell';

const stages = [
  'Submitted',
  'Principal confirmation',
  'Cost and supplier validation',
  'Credit and risk review',
  'Approved',
  'Funding found',
  'Execution and milestones',
  'Delivery and acceptance',
  'Invoicing and settlement',
  'Completed',
];
const costs: Record<string, number> = {
  '43': 1700000,
  '44': 700000,
  '41': 1300000,
  '38': 2200000,
  '39': 400000,
  '36': 1500000,
  '33': 700000,
  '29': 1100000,
  '31': 800000,
  '45': 35000000,
};
export const documents = [
  'Purchase order or LPO copy',
  'Supplier quotation or pro forma purchase order',
  'Execution cost schedule',
  'Project execution timeline',
];
export function OrderDetail({ order: o, live = false }: { order: OrderRow; live?: boolean }) {
  const { base, statuses, changeStatus, splits } = usePreview();
  const status = live ? o.status : (statuses[o.id] ?? o.status);
  const set = (value: string) => changeStatus(o.id, value);
  const [converted, convert] = useState(false);
  const [evidence, add] = useState('');
  const cost = !live && costs[o.id];
  const done = status === 'Completed';
  const accepted = done || status === 'Invoicing';
  const delivered = accepted || status === 'Delivery and acceptance';
  const executing = delivered || status === 'Execution in progress' || status === 'Overdue';
  const completed = done
    ? 10
    : accepted
      ? 8
      : delivered
        ? 7
        : executing
          ? 6
          : status === 'Rejected'
            ? 1
            : status === 'Under review'
              ? 4
              : ['Cancelled', 'Withdrawn'].includes(status)
                ? 0
                : 5;
  const fields: Record<string, string> = {
    'PO or LPO number': o.number,
    'Order value': o.amount,
    'Issue date': o.issue ?? (cost ? '02/09/2026' : '—'),
    Buyer: o.buyer,
    Supplier: o.supplier,
    'Expected delivery': o.due,
  };
  if (cost)
    Object.assign(fields, {
      'Estimated execution cost': money(String(cost)),
      'Your contribution': '20%',
      'Amount requested': money(String(cost * 0.8)),
      Tenor: '60 days',
    });
  return (
    <>
      <Stats
        items={[
          [o.number, <code key="amount">{o.amount}</code>, o.buyer + ' · delivery due ' + o.due],
          [
            'Status',
            <Badge key="status" text={status} />,
            status === 'Withdrawn'
              ? 'Withdrawn before funding'
              : status === 'Rejected'
                ? 'Could not be verified · cannot be financed'
                : status.startsWith('Awarded')
                  ? 'Funding due within 6 hours'
                  : 'Moving through the lifecycle',
          ],
        ]}
      />
      {cost && (
        <>
          {status === 'Approved' &&
            (splits[o.id] ? (
              <Card title={'Funding rounds · ' + o.number}>
                <SplitRows order={o} parts={splits[o.id]!} />
              </Card>
            ) : (
              <ApprovedActions order={o} />
            ))}
          {status === 'Withdrawn' && (
            <button className="lp-outline" onClick={() => set('Under review')}>
              Resubmit application
            </button>
          )}
          <Card
            title="Lifecycle"
            action={
              status === 'Under review' ? (
                <Modal
                  primary
                  label="Cancel application"
                  title="Cancel application?"
                  submit="Cancel application"
                  save={() => set('Cancelled')}
                >
                  {o.number}
                </Modal>
              ) : status === 'Overdue' ? (
                <Modal
                  primary
                  label="Settle"
                  title={'Settle ' + o.number}
                  submit="Pay ₦1,208,280"
                  save={() => set('Completed')}
                >
                  <p>
                    Pay ₦1,200,000 plus ₦8,280 late fee from your Operational Account (₦2,750,000
                    available).
                  </p>
                  <Pin />
                </Modal>
              ) : null
            }
          >
            <ProgressSteps
              labels={stages}
              completed={completed}
              rejected={status === 'Rejected' || ['Cancelled', 'Withdrawn'].includes(status)}
            />
          </Card>
          {executing && (
            <Card title="Execution and delivery">
              <div className="grid grid-cols-2 gap-4 px-5 py-4">
                <div>
                  <small>Disbursement model</small>
                  <b className="block">Direct payment to the verified supplier</b>
                </div>
                <div>
                  <small>Milestone releases</small>
                  <b className="block">Evidence approved before each release</b>
                </div>
              </div>
              <Table
                heads={['Stage', 'Status']}
                rows={[
                  'Materials procured',
                  'Execution in progress',
                  'Delivery to the buyer',
                  'Buyer acceptance',
                ].map((name, i) => [
                  name,
                  <Badge
                    key={name}
                    text={
                      i === 3 && accepted
                        ? 'Accepted'
                        : i === 3 && delivered
                          ? 'Awaiting buyer'
                          : delivered || !i
                            ? 'Done'
                            : i === 1
                              ? 'In progress · 62%'
                              : 'Pending'
                    }
                    tone={!delivered && i > 1 ? 'amber' : accepted && i === 3 ? 'green' : 'blue'}
                  />,
                ])}
              />
              <div className="lp-foot flex flex-wrap items-center gap-2">
                {!done &&
                  (converted ? (
                    <span>Conversion requested (preview)</span>
                  ) : (
                    <Modal
                      label="Convert to IDF"
                      title="Convert to IDF"
                      submit="Request conversion"
                      save={() => convert(true)}
                    >
                      <p>This refinances the accepted purchase order through IDF.</p>
                      <section className="rounded-2xl bg-[#ebbb32] p-4 text-xs">
                        <b className="block mb-1">Needed before conversion</b>Delivery accepted ·
                        Final bill verified and acknowledged by the buyer · IDF eligibility, credit
                        and exposure checks passed · Original financier settled or consenting
                      </section>
                    </Modal>
                  ))}
                {accepted ? (
                  'Delivery accepted by the buyer.'
                ) : delivered ? (
                  <button className="lp-outline" onClick={() => set('Invoicing')}>
                    Buyer accepts delivery (demo)
                  </button>
                ) : (
                  <>
                    {evidence || 'Upload evidence for each milestone.'}
                    <Modal
                      label="Upload milestone evidence"
                      title="Upload milestone evidence"
                      submit="Submit evidence"
                      save={(d) => add((d.get('file') as File).name)}
                    >
                      <p>
                        Upload photos, delivery notes or progress documents. Evidence must be
                        approved before the next release.
                      </p>
                      <label>
                        Evidence
                        <input required type="file" name="file" />
                      </label>
                    </Modal>
                    <button className="lp-primary" onClick={() => set('Delivery and acceptance')}>
                      Record delivery
                    </button>
                  </>
                )}
              </div>
            </Card>
          )}
        </>
      )}
      <Card title="Purchase order details">
        <dl className="lp-fields">
          {Object.entries(fields).map(([label, value], i) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value}
                {cost && i < 3 ? ' · locked' : ''}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      {cost && (
        <Card title="Documents">
          {[...documents, ...(delivered ? ['Delivery note'] : [])].map((doc, i) => (
            <Row key={doc} title={doc} action={<Badge text="Uploaded" />}>
              Document type · {i === 0 ? 'Purchase order' : i === 4 ? doc : 'Other'}
            </Row>
          ))}
        </Card>
      )}
      <Link href={base + '/purchase-orders' + (live ? '/api' : '')}>← Purchase orders</Link>
    </>
  );
}

function SplitPreview({ order }: { order: OrderRow }) {
  const [parts, set] = useState(2);

  return (
    <>
      <p>{order.amount} split into equal parts. Each part gets its own funding round.</p>
      <label>
        Number of parts
        <select name="parts" value={parts} onChange={(e) => set(Number(e.target.value))}>
          {[2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <SplitRows order={order} parts={parts} />
    </>
  );
}
function SplitRows({ order, parts }: { order: OrderRow; parts: number }) {
  const total = Number(order.amount.replace(/[₦,]/g, ''));
  return (
    <section className="divide-y divide-slate-200">
      {splitPreview(total, parts).map((part, i) => (
        <code className="flex justify-between py-2" key={i}>
          {order.number}-{String.fromCharCode(65 + i)}
          <b>{money(String(part))}</b>
        </code>
      ))}
    </section>
  );
}
function ApprovedActions({ order }: { order: OrderRow }) {
  const { changeStatus, levels, saveLevel, splitOrder } = usePreview();
  const total = Number(order.amount.replace(/[₦,]/g, ''));
  const level = levels[order.id] ?? 80;
  const [percent, set] = useState(level);
  return (
    <section className="flex gap-2 flex-wrap items-center">
      <Modal
        label={'Adjust financing level · ' + level + '%'}
        title="Adjust financing level"
        submit="Save"
        save={() => saveLevel(order.id, percent)}
        reset={() => set(level)}
      >
        <p>
          {order.number} · {order.amount} · Allowed range 40–80%
        </p>
        <label>
          Advance: {percent}% = {money(String((total * percent) / 100))}
          <input
            type="range"
            min={40}
            max={80}
            value={percent}
            onChange={(e) => set(Number(e.target.value))}
          />
        </label>
      </Modal>
      <Modal
        label="Split PO"
        title={'Split ' + order.number}
        submit="Split purchase order"
        save={(d) => splitOrder(order.id, Number(d.get('parts')))}
      >
        <SplitPreview order={order} />
      </Modal>
      <Modal
        label="Withdraw application"
        title={'Withdraw ' + order.number + '?'}
        submit="Withdraw purchase order"
        save={() => changeStatus(order.id, 'Withdrawn')}
      >
        <p>It will be taken out before the funding round starts. You can submit it again later.</p>
      </Modal>
    </section>
  );
}
