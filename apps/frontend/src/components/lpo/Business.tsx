import { BankChange } from './Actions';
import Link from 'next/link';
import { useState } from 'react';
import { DocumentsNavIcon } from '../portal/PortalSidebarIcons';
import { Badge, Card, Hero, Modal, Row, Stats } from './Ui';

const business = {
  'Legal name': 'Nkiru Retail Ltd',
  Industry: 'Distribution & FMCG',
  'CAC number': 'RC ••••567',
  TIN: '••••••4521',
  Address: '14 Admiralty Way, Lekki, Lagos',
  Email: 'finance@nkiruretail.com',
  'Operational address': 'Plot 7, Apapa Industrial Estate, Lagos',
  'NIPOST code': '10010100000',
  'VAT number': '••••••8812',
};
const verified = <Badge text="Verified" />;
const checks = [
  ['Business information', 'Nkiru Retail Ltd · Distribution & FMCG'],
  ['Registration documents', 'CAC certificate, Memorandum and Articles, status report'],
  ['Tax and VAT', 'TIN and VAT registration number'],
  ['Business location', 'Operational address, NIPOST code, utility bill'],
  ['Directors & shareholders', 'Nkiru Obi · Chidi Eze'],
  ['Contact persons', 'Nkiru Obi · NIN verified'],
  ['Bank account', 'Operational account · name verified'],
  ['Guarantors', '2 business owners · NIN verified'],
  ['Transaction PIN', 'Created'],
];
export function Profile() {
  return (
    <>
      <Hero
        title="Your business profile"
        description="Verified details that buyers and financiers rely on before they trade with you."
        tags={['Verified', '2 guarantors on file']}
      />
      <Stats
        items={[
          ['Verification', verified, 'Approved 2 Oct 2026'],
          ['Account status', 'Active', 'Vendor · 2 guarantors on file'],
        ]}
      />
      <Card title="Business">
        <p className="px-5 pb-4 text-[13px] text-[#495975]">
          Verified details are locked. To change them, request a change in V-Inveztor Verification.{' '}
          <Link href="/verification" prefetch={false}>
            <b>Request a change</b>
          </Link>
        </p>
        <div className="lp-fields">
          {Object.entries(business).map(([key, value]) => (
            <div key={key}>
              <small>{key}</small>
              {/number|TIN|code/.test(key) ? <code>{value}</code> : value}
            </div>
          ))}
        </div>
      </Card>
      <Card title="Directors, shareholders & contact persons">
        <Row title="Nkiru Obi">Director & shareholder · Managing Director · 60%</Row>
        <Row title="Chidi Eze">Shareholder · 40%</Row>
        <Row title="Nkiru Obi">Contact person · Director · NIN verified</Row>
      </Card>
      <Card title="Bank account">
        <Row title="Access Bank · Nkiru Retail Ltd" action={<BankChange />}>
          <code>••••••6789 · Operational Account</code>
        </Row>
      </Card>
      <Card title="Guarantors">
        {['Emeka Danjuma', 'Ifeoma Nwosu'].map((name) => (
          <Row key={name} title={name} action={verified}>
            Business owner · ID verified
          </Row>
        ))}
        <div className="lp-foot">Two guarantors are required for every vendor account.</div>
      </Card>
    </>
  );
}
export function Upload({ add, label }: { add: (name: string) => void; label: string }) {
  return (
    <Modal
      primary
      label={label}
      title="Upload document"
      save={(data) => add((data.get('file') as File).name)}
    >
      <label>
        Select a sample file
        <input type="file" name="file" required />
      </label>
    </Modal>
  );
}
export function Kyc() {
  const [requested, request] = useState(false);
  const [file, set] = useState('');
  return (
    <>
      <Hero
        title="KYC & verification"
        description="Everything compliance has verified about your business, in one place."
        tags={['Verified', '9 items']}
      />
      <Stats
        items={[
          ['Verification status', verified, 'Approved 2 Oct 2026'],
          [
            'Optional document',
            'CAC annual returns',
            file ? file + ' · Preview only' : 'Not uploaded · add it any time',
            <Upload key="upload" label="Upload" add={set} />,
          ],
        ]}
      />
      <Card
        title="Verified information"
        action={
          <Modal
            title="Request a change"
            label={requested ? 'Change requested' : 'Request a change'}
            save={() => request(true)}
            submit="Send request"
          >
            <p>
              Changes to verified details go through compliance review. Your current details stay
              active until approved.
            </p>
            <label>
              What needs to change?
              <select>
                {checks.map(([title]) => (
                  <option key={title}>{title}</option>
                ))}
              </select>
            </label>
            <label>
              Details
              <textarea required />
            </label>
          </Modal>
        }
      >
        {checks.map(([title, note]) => (
          <Row key={title} title={title} action={verified}>
            {note}
          </Row>
        ))}
      </Card>
    </>
  );
}
const agreement = 'Vendor Financing Agreement';
const files = [
  'CAC certificate of incorporation',
  'Memorandum and Articles of Association',
  'CAC status report',
  'Utility bill (operational address)',
  'NIN · Nkiru Obi',
  agreement,
  'PO-0043 purchase order pack',
];
const agreements: [string, string][] = [
  ['Platform Terms of Service', 'v2.1'],
  ['Privacy Policy', 'v1.4'],
  [agreement, 'v1.0'],
  [agreement + ' (amended)', 'v1.1'],
];
export function DocumentRow({
  name,
  note,
  status,
  version,
}: {
  name: string;
  note: string;
  status: string;
  version?: string;
}) {
  const [accepted, accept] = useState(false);
  const review = !accepted && status === 'Action required';
  return (
    <div className="lp-row">
      <DocumentsNavIcon />
      <div className="mr-auto">
        <strong>{name}</strong> <code className="text-[#8998af]">{version}</code>
        <small>{accepted ? 'Accepted in preview' : note}</small>
      </div>
      <Badge text={accepted ? 'Accepted' : status} />
      <Modal
        save={review ? () => accept(true) : undefined}
        submit="Accept"
        title={name}
        version={version}
        footer={
          !version && (
            <span className="mr-auto order-first">
              <Badge text={status} />
            </span>
          )
        }
        label={review ? 'Review' : 'View'}
        primary={review}
      >
        {!review && <p>{accepted ? 'Accepted in preview' : note}</p>}
        {version ? (
          <>
            <p className={review ? 'lp-box min-h-[120px]' : 'lp-box min-h-[140px]'}>
              Agreement text supplied by Legal appears here.{' '}
              {review && 'This preview shows the acceptance step only.'}
            </p>
            {review && (
              <label>
                <input type="checkbox" required /> I have read and accept this agreement.
              </label>
            )}
          </>
        ) : (
          <section
            aria-label="Sample document preview"
            className="rounded-xl bg-[#edf2fa] h-[200px] p-[22px]"
          >
            {[90, 100, 75, 95, 60, 100, 85, 70, 50].map((w, i) => (
              <div key={i} style={{ width: w + '%' }} className="h-2 mb-3 rounded bg-[#c7d3e3]" />
            ))}
          </section>
        )}
      </Modal>
    </div>
  );
}
export function Documents() {
  const [added, set] = useState<string[]>([]);
  return (
    <>
      <Hero
        title="Documents"
        description="Your KYC files, agreements and purchase order packs, all in one place."
        tags={[7 + added.length + ' files', added.length + ' in review']}
      />
      <div className="lp-tools">
        Upload supporting files any time. New files go to compliance for review.
        <Upload label="+ Upload document" add={(name) => set([...added, name])} />
      </div>
      <Card title="Documents">
        {files.map((name, i) => (
          <DocumentRow
            key={name}
            name={name}
            status="Verified"
            note={
              i < 5
                ? 'KYC · Uploaded 2 Oct 2026'
                : i === 5
                  ? 'Legal · Signed 2 Oct 2026'
                  : 'Purchase order · Uploaded 28 Sep 2026'
            }
          />
        ))}
        {added.map((name, i) => (
          <DocumentRow key={i} name={name} status="Under review" note="Local preview" />
        ))}
      </Card>
      <Card title="Agreements">
        {agreements.map(([name, version], i) => (
          <DocumentRow
            key={version}
            name={name}
            version={version}
            status={i === 3 ? 'Action required' : 'Accepted'}
            note={i === 3 ? 'Review and accept to keep trading' : 'Accepted 2 Oct 2026'}
          />
        ))}
      </Card>
    </>
  );
}
