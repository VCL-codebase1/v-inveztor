import { DocumentRow } from './Business';
import { SecurityChange } from './Actions';
import { orders } from './orders';
import { ProgressSteps } from './Ui';
import Link from 'next/link';
import { useState } from 'react';
import { usePreview } from './Shell';
import { EmptyIcon, Badge, Card, Filters, Hero, Modal, Row, Stats, Table } from './Ui';

const vendorCategories = ['All', 'Purchase orders', 'Bidding', 'Money', 'Disputes', 'Account'];
const messages: [string, string, number][] = [
  ['Financier D awarded PO-0038', 'Lowest eligible financing cost · funding due within 6 hours', 2],
  ['Late payment: PO-0031 is 7 days overdue', 'Daily notice 7 · late fee ₦8,280 accrued so far', 3],
  [
    '2 funding rounds have closed',
    'PO-0041, PO-0038 · awarded to the lowest eligible financing cost',
    2,
  ],
  ['PO-0044 needs supporting documents', 'buyer requested clarification', 1],
  ['PO-0039 rejected', 'Duplicate PO reference', 1],
  ['Withdrawal failed', 'Ref WDR-4412 · no money left your account', 3],
  ['Dispute DSP-0007 is under review', '48-hour clock running · 31h left', 4],
  ['Bid received on PO-0041', 'Financier C · ₦1,380,000', 2],
  ['PO-0041 is live for bidding', 'Closes in 04:12:30', 2],
  ['Wallet credited: ₦1,883,070', 'PO-0043 disbursement · funds in your Operational Account', 3],
  ['Payment received from buyer', 'PO-0029 · ABC Distribution', 3],
  ['Funds moved to the settlement account', 'PO-0029', 3],
  ['PO-0029 settled', 'Transaction closed', 1],
  ['PO-0036 matures in 6 days', '₦2,100,000 expected from Delta Logistics', 3],
  ['buyer confirmed PO-0043', 'ABC Distribution · 100% confirmed', 1],
  [
    'Your application is under review',
    'We will notify you by email and SMS when it is approved',
    5,
  ],
  ['Documents received', 'Compliance has your CAC documents, NIN and utility bill', 5],
  ['Greenfield Brewers Plc is under review', 'buyer onboarding', 5],
  ['Your account was verified', 'Welcome to V-Inveztor L/PO', 5],
];
const populatedUnread = [0, 1, 2, 3, 4, 5, 6, 15];
export function Notifications({ investor }: { investor?: [string, string, number][] }) {
  const categories = investor
    ? ['All', 'Bidding', 'Money', 'Investments', 'Disputes', 'Account']
    : vendorCategories;
  const [category, set] = useState('All');
  const { read, mark, empty } = usePreview();
  const inbox = investor ?? (empty ? messages.slice(-1) : messages);
  const unread = empty ? [0] : investor ? [0, 1, 9] : populatedUnread;
  return (
    <>
      <Hero
        title="Notifications"
        description="Everything that needs your attention, newest first."
        tags={[unread.length - read.length + ' unread', inbox.length + ' total']}
      />
      <Filters options={categories} value={category} onChange={set} />
      <Card
        title="Notifications"
        action={<button onClick={() => mark(unread)}>Mark all read</button>}
      >
        {category !== 'All' && !inbox.some(([, , c]) => categories[c] === category) && (
          <p className="lp-none">No notifications in this category.</p>
        )}
        {inbox.map(([name, note, c], i) => {
          const fresh = unread.includes(i) && !read.includes(i);
          return (
            (category === 'All' || category === categories[c]) && (
              <button
                key={name}
                className="lp-row lp-message"
                data-unread={fresh}
                disabled={!fresh}
                onClick={() => mark([...read, i])}
              >
                <span>
                  <strong>{name}</strong>
                  <small>
                    {note} · {categories[c]}
                  </small>
                </span>
              </button>
            )
          );
        })}
      </Card>
    </>
  );
}
const settings = [
  'Email',
  'SMS',
  'In-app',
  'Purchase order status and confirmations',
  'Bidding and funding round alerts',
  'Payments and wallet credits',
  'Late payment and default notices',
  'Dispute updates',
  'Failed transactions',
  'Maturity reminders',
];
export function Settings({ investor = false }: { investor?: boolean } = {}) {
  const [two, setTwo] = useState(true);
  const [off, set] = useState<string[]>([]);
  return (
    <>
      <Hero
        title="Settings"
        description="Control how and when we reach you, and keep your account secure."
        tags={['PIN protected', two ? 'Two-factor on' : 'Two-factor off']}
      />
      <Card title="Notifications">
        {(investor
          ? [
              ...settings.slice(0, 3),
              'New funding rounds, so you can prefund',
              'Bid status: won, lost, locked',
              'Wallet debits, top-ups and settlements',
              ...settings.slice(6, 8),
            ]
          : settings
        ).map((label) => (
          <Row
            title={label}
            key={label}
            action={
              <button
                className="lp-switch"
                role="switch"
                aria-label={label}
                aria-checked={!off.includes(label)}
                onClick={() =>
                  set(off.includes(label) ? off.filter((x) => x !== label) : [...off, label])
                }
              />
            }
          />
        ))}
      </Card>
      <Card title="Security">
        {!investor && (
          <Row
            title="Two-factor authentication"
            action={
              two ? (
                <Modal
                  label="Turn off"
                  title="Turn off two-factor?"
                  submit="Turn off"
                  save={() => setTwo(false)}
                >
                  <p>Anyone with your password could sign in. We will notify you.</p>
                </Modal>
              ) : (
                <button className="lp-outline" onClick={() => setTwo(true)}>
                  Turn on
                </button>
              )
            }
          >
            {two ? 'On' : 'Off'} · Preview
          </Row>
        )}
        <Row title="Password" action={<SecurityChange />}>
          Last changed 40 days ago
        </Row>
        <Row title="Transaction PIN" action={<SecurityChange pin />}>
          {investor ? 'Required for wallet withdrawals' : 'Required for withdrawals and transfers'}
        </Row>
      </Card>
      {!investor && (
        <Card title="Agreements">
          <DocumentRow
            name="Platform Terms of Service"
            version="v2.1"
            note="Review and accept to keep trading"
            status="Action required"
          />
        </Card>
      )}
      <Card title="Login & session security">
        <Row
          title="Managed in V-Inveztor Account"
          action={
            <Link prefetch={false} className="lp-primary" href="/profile">
              Open Account
            </Link>
          }
        >
          Two-factor authentication, password, active sessions and sign-out are shared by every
          V-Inveztor product, so you manage them in one place.
        </Row>
      </Card>
    </>
  );
}
export function Disputes({ investor = false }: { investor?: boolean } = {}) {
  const { empty } = usePreview();
  const [rows, set] = useState<string[][]>(
    investor && !empty
      ? [
          [
            'DSP-0003',
            'PO-0031',
            'Payment',
            '30/09/2026 10:20',
            '20h left',
            'Under review',
            'Payment overdue',
          ],
        ]
      : empty
        ? []
        : [
            [
              'DSP-0007',
              'PO-0039',
              'Purchase order',
              '01/10/2026 09:15',
              '31h left',
              'Under review',
              'Not eligible decision: duplicate PO reference',
            ],
            [
              'DSP-0006',
              'DSB-0405',
              'Disbursement',
              '28/09/2026',
              '—',
              'Resolved',
              'Delayed disbursement',
            ],
          ],
  );
  const count = rows.filter((r) => r[5] !== 'Resolved').length;
  return (
    <>
      <Hero
        title="Disputes"
        description={
          investor
            ? 'Raise an issue with an investment or a payment. We aim to resolve every dispute within 48 hours.'
            : 'Raise an issue with a purchase order, payment or disbursement. We aim to resolve every dispute within 48 hours.'
        }
        tags={[count + ' open', '48-hour target']}
      />
      <Stats
        items={[
          ['Open disputes', count, 'Target: resolved within 48 hours'],
          ['Resolved', rows.length - count, 'All time'],
        ]}
      />
      <Card
        title="Your disputes"
        action={
          <Modal
            primary
            label="Raise a dispute"
            title="Raise a dispute"
            submit="Submit dispute"
            save={(d) =>
              set([
                [
                  'Preview ' + (rows.length + 1),
                  String(d.get('ref')),
                  String(d.get('category')),
                  'Preview',
                  '48h left',
                  'Open',
                  String(d.get('issue')),
                ],
                ...rows,
              ])
            }
          >
            <p>We aim to resolve every dispute within 48 hours.</p>
            <label>
              What is this about?
              {empty || investor ? (
                <input name="ref" required />
              ) : (
                <select name="ref" defaultValue="PO-0043">
                  {orders.map((o) => (
                    <option key={o.id}>{o.number}</option>
                  ))}
                </select>
              )}
            </label>
            <label>
              Category
              <select name="category" defaultValue="Purchase order">
                <option>Purchase order</option>
                <option>Payment</option>
                <option>{investor ? 'Investment' : 'Disbursement'}</option>
              </select>
            </label>
            <label>
              What went wrong?
              <textarea name="issue" required />
            </label>
            <label>
              Evidence (optional)
              <input type="file" />
            </label>
          </Modal>
        }
      >
        {!rows.length ? (
          <div className="px-5 py-10 text-center">
            <EmptyIcon />
            No disputes
            <p className="mt-1 text-[#8998af]">
              If something goes wrong with{' '}
              {investor
                ? 'an investment or a payment'
                : 'a purchase order, payment or disbursement'}
              , raise it here. We aim to resolve every dispute within 48 hours.
            </p>
          </div>
        ) : (
          <Table
            heads={['Dispute', 'Reference', 'Category', 'Raised', 'Time left', 'Status']}
            rows={rows.map(([id, ref, c, date, time, status, issue]) => [
              <Modal
                plain
                key="id"
                label={id!}
                title={id + ' · ' + ref}
                submit="Escalate"
                cancel="Close"
                save={
                  status === 'Escalated' || status === 'Resolved'
                    ? undefined
                    : () =>
                        set(
                          rows.map((r) =>
                            r[0] === id ? [...r.slice(0, 5), 'Escalated', r[6]!] : r,
                          ),
                        )
                }
              >
                <p>
                  {c} · raised {date}
                </p>
                <ProgressSteps
                  labels={['Open', 'Escalated', 'Under review', 'Resolved']}
                  completed={status === 'Open' ? 1 : status === 'Resolved' ? 4 : 2}
                />
                <div>
                  <small>Issue</small>
                  <strong className="block">{issue}</strong>
                </div>
                <div>
                  <small>Time left</small>
                  <strong className="block">{time?.replace(' left', ' of 48h')}</strong>
                </div>
              </Modal>,
              <code key="ref">{ref}</code>,
              c,
              <code key="date" className="text-[12px]">
                {date}
              </code>,
              time,
              <Badge key="badge" text={status!} tone={status === 'Resolved' ? 'green' : 'blue'} />,
            ])}
          />
        )}
      </Card>
    </>
  );
}
const faq = [
  [
    'Why was my purchase order marked Not eligible?',
    'Check your notifications for the reason, such as a duplicate PO reference. You can raise a dispute if the decision looks incorrect.',
  ],
  [
    'Who picks the winning bid?',
    'The lowest eligible financing cost wins. The earliest accepted bid wins a tie.',
  ],
  [
    'When do I receive funds?',
    'The winning financier has six hours to fund. Check your Operational Account for the confirmed disbursement.',
  ],
];
export function Support({ investor = false }: { investor?: boolean } = {}) {
  const { empty } = usePreview();
  const [tickets, set] = useState<string[]>([]);
  return (
    <>
      <Hero
        title="Help & support"
        description="Answers to common questions, and a real person when you need one."
        tags={['Replies to your email', 'Business days']}
      />
      <Stats
        items={[
          [
            'Email',
            <a key="mail" href="mailto:support@v1tfp.com">
              support@v1tfp.com
            </a>,
            'Replies to your registered email',
          ],
          [
            'Phone',
            <a key="phone" href="tel:+2348000000000">
              +234 800 000 0000
            </a>,
            'Business days',
          ],
          [
            'Raise a ticket',
            'Describe your issue',
            '',
            <Modal
              key="ticket"
              title="Open a support ticket"
              submit="Send"
              primary
              label="Open ticket"
              save={(d) =>
                set([...tickets, String(d.get('topic')) + ' · ' + String(d.get('issue'))])
              }
            >
              <p>We reply to your registered email.</p>
              <label>
                Topic
                <select name="topic">
                  <option>PO or confirmation</option>
                  <option>{investor ? 'Wallet or settlement' : 'Wallet or withdrawal'}</option>
                  <option>Funding or bidding</option>
                  <option>KYC or account</option>
                  <option>Other</option>
                </select>
              </label>
              <label>
                Message
                <textarea required name="issue" />
              </label>
            </Modal>,
          ],
        ]}
      />
      <Card title="Your tickets">
        {tickets.map((t, i) => (
          <Row key={i} title={'Preview ' + (i + 1)} action={<Badge text="Open" />}>
            {t}
          </Row>
        ))}
        {empty ? (
          !tickets.length && <p className="lp-none">No tickets yet.</p>
        ) : (
          <Row
            title={<code>{investor ? 'TKT-2012' : 'TKT-2041'}</code>}
            action={<Badge text="Resolved" />}
          >
            {investor ? 'Wallet or settlement' : 'Wallet or withdrawal'}
          </Row>
        )}
      </Card>
      <Card title="Frequently asked questions">
        {(investor
          ? [
              [
                'Why do I need 1.5× the purchase order in my wallet?',
                'This amount stays committed while your bid is active. If you win, only your bid amount is debited.',
              ],
              [
                'How is my return worked out?',
                'Multiply the financed amount by your accepted rate.',
              ],
              ['When do I get paid?', 'Settlement follows within 24 hours of buyer repayment.'],
              ['Can I change or withdraw a bid?', 'Submitted bids are final.'],
            ]
          : faq
        ).map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </Card>
    </>
  );
}
