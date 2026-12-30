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
  const { base, statuses, changeStatus } = usePreview();
  const status = live ? o.status : (statuses[o.id] ?? o.status);
  const set = (value: string) => changeStatus(o.id, value);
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
              : status === 'Cancelled'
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
            status === 'Rejected'
              ? 'Could not be verified · cannot be financed'
              : status.startsWith('Awarded')
                ? 'Funding due within 6 hours'
                : 'Moving through the lifecycle',
          ],
        ]}
      />
      {cost && (
        <>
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
              rejected={status === 'Rejected' || status === 'Cancelled'}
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
                      save={(d) => add((d.get('file') as File).name)}
                    >
                      <input aria-label="Evidence" required type="file" name="file" />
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
