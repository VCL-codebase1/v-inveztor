import { useState } from 'react';
import { Badge, Hero, Card, Row, Stats, Modal } from '../Ui';
import { DocumentRow, Upload } from '../Business';
import { BankChange, Pin } from '../Actions';
import { usePreview } from '../Shell';
import { ngn } from './model';
function Check({ index, title, note }: { index: number; title: string; note: string }) {
  const [saved, save] = useState(false);
  return (
    <Row
      title={
        <Modal plain label={title} title={title} submit="Save" save={() => save(true)}>
          <p>{note}</p>
          {index === 0 ? (
            <>
              <label>
                Primary contact name
                <input required pattern=".*[^ ].*" />
              </label>
              <label>
                Phone
                <input required type="tel" pattern="[+]?[0-9]{7,15}" />
              </label>
            </>
          ) : index < 5 ? (
            <label>
              Upload file
              <input type="file" required accept=".pdf,.jpg,.jpeg,.png" />
            </label>
          ) : index === 5 ? (
            <>
              <label>
                Bank
                <select>
                  <option>GTBank</option>
                  <option>Access Bank</option>
                  <option>Zenith Bank</option>
                </select>
              </label>
              <label>
                Account number
                <input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} />
              </label>
            </>
          ) : index === 6 ? (
            <>
              <Pin label="Choose a 4-digit PIN" name="new" />
              <Pin label="Confirm PIN" name="confirm" />
            </>
          ) : (
            <>
              <div className="border border-slate-200 rounded-xl p-4 h-[110px]">
                Agreement text supplied by Legal appears here.
              </div>
              <label>
                <input type="checkbox" required /> I have read and accept the Investor Funding
                Agreement.
              </label>
            </>
          )}
        </Modal>
      }
      action={<Badge text={saved ? 'Saved in preview' : 'Verified'} />}
    >
      {note}
    </Row>
  );
}
const checks = [
  ['Investor type and contact details', 'Corporate · Meridian Capital Ltd · primary contact'],
  ['Identity of authorised signatory', 'NIN slip or card'],
  ['Proof of address', 'Utility bill, not older than 3 months'],
  ['Corporate documents', 'CAC certificate, status report, directors and beneficial owners'],
  ['Source of funds', 'Bank statement or audited accounts'],
  ['Bank account', 'Your Operational Account. The account name is checked automatically.'],
  ['Transaction PIN', 'A 4-digit PIN that approves withdrawals from your wallet'],
  ['Investor Funding Agreement', 'Review and accept'],
];
const details = {
  'Legal name': 'Meridian Capital Ltd',
  'Shown to others as': 'Financier B',
  Email: 'treasury@meridiancap.ng',
  'CAC number': <code>RC ••••204</code>,
  Address: '12 Kofo Abayomi St, Victoria Island, Lagos',
  'Authorised signatory': 'Tunde Bakare · NIN verified',
};
export function Account({ kyc = false }) {
  const { wallet } = usePreview();
  const [sent, set] = useState(false);
  const change = sent ? (
    'Change requested in preview'
  ) : (
    <Modal
      plain={!kyc}
      label="Request a change"
      title="Request a change"
      save={() => set(true)}
      submit="Send preview request"
    >
      <label>
        What needs changing?
        <textarea required />
      </label>
    </Modal>
  );
  return (
    <>
      <Hero
        title={kyc ? 'KYC & verification' : 'Your profile'}
        description={
          kyc
            ? 'Everything compliance checks before you can invest.'
            : 'The investor details compliance verified, and the account your money moves through.'
        }
        tags={kyc ? ['Verified', '8 items'] : ['Corporate', 'Meridian Capital Ltd']}
      />
      <Stats
        items={
          kyc
            ? [['Verification status', <Badge key="v" text="Verified" />, 'Approved 21 Jul 2026']]
            : [
                ['Verification', <Badge key="v" text="Verified" />, 'Approved 21 Jul 2026'],
                ['Investor type', 'Corporate', 'Minimum investment ₦1,000,000'],
              ]
        }
      />
      {kyc ? (
        <Card title="Verification checklist" action={change}>
          {checks.map(([title, note], i) => (
            <Check key={title} title={title!} note={note!} index={i} />
          ))}
        </Card>
      ) : (
        <>
          <Card title="Investor details">
            <div className="fi-details">
              <div>
                Verified details are locked. To change them, request a change in V-Inveztor
                Verification. {change}
              </div>
              <dl>
                {Object.entries(details).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Card>
          <Card title="Your accounts">
            <Row title="Wallet (Master Account)" action={<code>{ngn(wallet.balance)}</code>}>
              Funds you bid with · held with the platform&apos;s partner bank
            </Row>
            <Row
              title="GTBank · Meridian Capital Ltd"
              action={
                <>
                  <Badge text="Verified" />
                  <BankChange />
                </>
              }
            >
              <code>••••••3321 · Operational Account</code>
            </Row>
            <Row title="Settlement account">
              Where repayments pass through before they reach your wallet
            </Row>
          </Card>
        </>
      )}
    </>
  );
}
const docs = [
  'NIN · authorised signatory',
  'Proof of address',
  'CAC certificate and status report',
  'Directors and beneficial owners',
  'Source of funds statement',
];
const agreements = [
  ['Investor Funding Agreement', 'v1.0'],
  ['Platform Terms of Service', 'v2.1'],
  ['Privacy Policy', 'v1.4'],
  ['Investor Funding Agreement (amended)', 'v1.1'],
] as const;
export function Files() {
  const [added, set] = useState<string[]>([]);
  return (
    <>
      <Hero
        title="Documents"
        description="Your KYC files and agreements, all in one place."
        tags={[docs.length + added.length + ' files', added.length + ' in review']}
      />
      <div className="lp-tools">
        Upload supporting files any time. New files go to compliance for review.
        <Upload label="+ Upload document" add={(name) => set([...added, name])} />
      </div>
      <Card title="Documents">
        {[...docs, ...added].map((name, i) => (
          <DocumentRow
            key={i}
            name={name}
            status={i < 5 ? 'Verified' : 'Under review'}
            note={i < 5 ? 'KYC · Uploaded 20 Jul 2026' : 'Local preview'}
          />
        ))}
      </Card>
      <Card title="Agreements">
        {agreements.map(([name, version], i) => (
          <DocumentRow
            key={version}
            name={name}
            version={version}
            status={i === 3 ? 'Action required' : 'Accepted'}
            note={i === 3 ? 'Review and accept to keep bidding' : 'Accepted 21 Jul 2026'}
          />
        ))}
      </Card>
    </>
  );
}
export const inbox: [string, string, number][] = [
  [
    'Late payment: PO-0031 is 7 days overdue',
    'Delta Logistics has not paid · you earn a daily accrual after the 5 working day grace period',
    3,
  ],
  [
    'Funding round starting: PO-0043',
    'Opens in 2 hours · prefund 1.5× the purchase order value to take part',
    1,
  ],
  ['Your bid on PO-0041 is locked', 'Rank 2 of 3 · closes in 04:12:30', 1],
  ['Settlement in progress: STL-0222', 'PO-0021 repaid · settlement due within 24 hours', 2],
  ['Wallet top-up failed', 'Ref TOP-3391 · no money left your bank account', 2],
  ['Bid lost: PO-0027', 'The vendor chose another financier · funds released', 1],
  ['Funds moved to the settlement account', 'PO-0029', 2],
  ['PO-0029 settled', 'Buyer and return paid to your wallet', 3],
  ['Wallet debited ₦1,680,000', 'PO-0036 funding', 2],
  ['Dispute DSP-0003 is under review', 'PO-0031 · 48-hour clock running', 4],
  ['Your account was verified', 'Welcome to V-Inveztor L/PO', 5],
];
