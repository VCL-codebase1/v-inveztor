import { useState, useRef } from 'react';
import Link from 'next/link';
import { usePreview } from './Shell';
import { Avatar, Badge } from './Ui';

const directory = [
  ['Unity Telecoms Ltd', 'RC100001', 'Telecommunications', 'Approved'],
  ['Sterling Packaging Ltd', 'RC100003', 'Packaging', 'Under review'],
  ['Northern Mills Ltd', 'RC100004', 'Food processing', 'Not approved'],
  ['ABC Distribution', 'RC100005', 'Distribution', 'Approved'],
] as const;
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function Trade({ index }: { index: number }) {
  const [count, set] = useState(0);
  return (
    <section
      className="lp-box grid gap-3"
      onChange={(e) => set(e.currentTarget.querySelectorAll('input:valid').length)}
    >
      <b>
        Trade {index + 1} <small className="float-right">{count} of 4 documents</small>
      </b>
      {['Invoice', 'Purchase order (PO)', 'Delivery note', 'Transactional bank statement'].map(
        (label) => (
          <label key={label}>
            {label}
            <input type="file" required />
          </label>
        ),
      )}
    </section>
  );
}
export function PrincipalWizard() {
  const { principals, setPrincipals, base } = usePreview();
  const ref = useRef<HTMLDialogElement>(null);
  const [step, go] = useState(0);
  const [company, name] = useState('');
  const [registration, rc] = useState('');
  const [contacts, addContact] = useState(2);
  const [extraTrades, addTrade] = useState(0);
  const [confirmed, confirm] = useState(false);
  const [summary, review] = useState<FormData>();
  const query = normalize(company);
  const code = normalize(registration);
  const match = directory.find(
    ([n, r]) =>
      normalize(r) === code ||
      (query.length >= 3 &&
        (normalize(n) === query || n.toLowerCase().startsWith(company.trim().toLowerCase() + ' '))),
  );
  const [buyer, cac, industry, status] = match ?? [
    company.trim(),
    registration.trim(),
    '',
    'Invited',
  ];
  const existing = principals.find(
    (p) => normalize(p.name) === normalize(buyer) || normalize(p.name) === query,
  );
  const invite = !match;
  const trades = extraTrades + (invite ? 3 : 0);
  const pending = status === 'Under review';
  const blocked = status === 'Not approved';
  const result = existing
    ? 'Already on your list'
    : invite
      ? 'Not on the platform yet'
      : pending
        ? 'On the platform, not approved yet'
        : blocked
          ? 'Not eligible'
          : 'Found on the platform';
  const title = [
    'Add a principal',
    result,
    'Add a principal',
    'Review & send',
    invite ? 'Invitation sent' : 'Link request sent',
  ][step];
  function move(i: number) {
    confirm(false);
    go(i);
    if (ref.current) ref.current.scrollTop = 0;
  }
  function record() {
    if (!existing)
      setPrincipals([
        ...principals,
        {
          name: buyer,
          status: pending ? status : invite ? 'Invited' : 'Link requested',
          note: pending
            ? 'Notify me when approved'
            : invite
              ? 'Invitation sent to ' + summary?.get('email0')
              : 'Awaiting buyer acceptance',
        },
      ]);
  }
  return (
    <>
      <button className="lp-primary" onClick={() => ref.current?.showModal()}>
        {principals.length ? '+ Add buyer' : '+ Add a buyer'}
      </button>
      <dialog
        ref={ref}
        className={step === 2 ? 'lp-wide' : 'lp-compact'}
        aria-label={title}
        onClose={() => {
          if (step === 4) record();
          move(0);
          name('');
          rc('');
          addContact(2);
          addTrade(0);
          review(undefined);
          ref.current?.querySelector('form')?.reset();
        }}
      >
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            if (step === 4 || (step === 1 && (pending || existing))) {
              if (step === 1) record();
              ref.current?.close();
              return;
            }
            if (step === 2) review(new FormData(e.currentTarget));
            move(step + 1);
          }}
        >
          {step === 4 && (
            <span className="mx-auto rounded-full bg-[#0e2342] text-white text-center text-3xl size-15 leading-15">
              ✓
            </span>
          )}
          <h2 className={step === 4 ? 'text-center' : ''}>{title}</h2>
          {step < 4 && !(step === 1 && existing) && (
            <section className="flex gap-1" aria-label="Progress">
              {Array.from({ length: invite ? 5 : 4 }, (_, i) => (
                <span
                  key={i}
                  className={
                    'h-1 flex-1 rounded ' +
                    (step === 3 || i <= step ? 'bg-teal-400' : 'bg-slate-200')
                  }
                />
              ))}
            </section>
          )}
          {step === 0 && (
            <>
              <label>
                Company name
                <input
                  required
                  pattern=".*[a-zA-Z0-9].*"
                  value={company}
                  onChange={(e) => name(e.target.value)}
                />
              </label>
              <label>
                CAC registration number (optional)
                <input
                  placeholder="RC 100001"
                  value={registration}
                  onChange={(e) => rc(e.target.value)}
                />
              </label>
              <small>Preview · Try Unity, Sterling, Northern Mills, ABC or a new company.</small>
            </>
          )}
          {step === 1 &&
            (invite && !existing ? (
              <>
                <section className="lp-warning">
                  <b>
                    {buyer} {cac}
                  </b>{' '}
                  is not registered. Check the details or invite this principal.
                </section>
                <p>We’ll ask their contacts to set up and verify the company.</p>
                <p>
                  <b>Who can be a principal?</b> A blue-chip company in Nigeria that pays on time.
                </p>
              </>
            ) : (
              <>
                <section className="lp-box flex items-center gap-2 flex-wrap">
                  <Avatar name={existing?.name ?? buyer} />
                  <span className="mr-auto">
                    <b>{existing?.name ?? buyer}</b>
                    <small className="block">{[cac, industry].filter(Boolean).join(' · ')}</small>
                  </span>
                  <Badge
                    text={existing?.status ?? status}
                    tone={existing ? undefined : blocked ? 'red' : pending ? 'blue' : 'green'}
                  />
                </section>
                <p>
                  {existing
                    ? 'This buyer is already on your list.'
                    : pending
                      ? 'Compliance is reviewing this buyer. We’ll notify you when they’re approved.'
                      : blocked
                        ? 'This buyer cannot be linked. Contact support if you need help.'
                        : 'This buyer is approved on the platform. Request a link so you can raise purchase orders against them. They will be asked to accept it.'}
                </p>
                <small>
                  You can see only their name and approval status. Their documents stay private.
                </small>
              </>
            ))}
          {step >= 1 && (
            <fieldset
              disabled={step !== 2}
              hidden={step !== 2}
              className="grid gap-4 min-w-0"
              key={buyer}
            >
              <b>
                {buyer} {cac}
              </b>
              {invite && (
                <>
                  <h3>Who should we invite?</h3>
                  {Array.from({ length: contacts }, (_, i) => (
                    <section className="lp-box grid gap-3" key={i}>
                      <b>Contact person {i + 1}</b>
                      <label>
                        Role
                        <select
                          name={'role' + i}
                          defaultValue={i === 1 ? 'Accounts payable' : 'Procurement officer'}
                        >
                          <option>Procurement officer</option>
                          <option>Accounts payable</option>
                          <option>Finance manager</option>
                        </select>
                      </label>
                      <label>
                        Full name
                        <input required name={'contact' + i} />
                      </label>
                      <section className="lp-pair">
                        <label>
                          Work email
                          <input required type="email" name={'email' + i} />
                        </label>
                        <label>
                          Phone number
                          <input required type="tel" />
                        </label>
                      </section>
                    </section>
                  ))}
                  <button
                    type="button"
                    className="lp-outline border-dashed!"
                    onClick={() => addContact(contacts + 1)}
                  >
                    + Add another contact person
                  </button>
                </>
              )}
              <h3>Your trading history</h3>
              <section className="lp-pair">
                <label>
                  Successful transactions
                  <input required type="number" min={3} defaultValue={3} />
                </label>
                <label>
                  Usual payment terms
                  <select name="terms">
                    {[30, 45, 60, 90].map((n) => (
                      <option key={n}>{n} days</option>
                    ))}
                  </select>
                </label>
              </section>
              {Array.from({ length: trades }, (_, i) => (
                <Trade index={i} key={i} />
              ))}
              <button
                type="button"
                className="lp-outline border-dashed!"
                onClick={() => addTrade(extraTrades + 1)}
              >
                + Add another trade
              </button>
            </fieldset>
          )}
          {step === 3 && (
            <>
              <section className="lp-pair">
                <span>
                  Buyer<b className="block">{buyer}</b>
                </span>
                <span>
                  CAC<b className="block">{cac || '—'}</b>
                </span>
              </section>
              {invite &&
                Array.from({ length: contacts }, (_, i) => (
                  <section key={i}>
                    <small>{String(summary?.get('role' + i))}</small>
                    <b className="block">{String(summary?.get('contact' + i))}</b>
                    {String(summary?.get('email' + i))}
                  </section>
                ))}
              <section className="lp-pair">
                <span>
                  Trades documented<b className="block">{trades}</b>
                </span>
                <span>
                  Terms<b className="block">{String(summary?.get('terms'))}</b>
                </span>
              </section>
              <label>
                <input
                  required
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => confirm(e.target.checked)}
                />{' '}
                I confirm the details are accurate
                {invite ? ' and these contacts agreed to be contacted' : ''}.
              </label>
            </>
          )}
          {step === 4 && (
            <>
              <p className="text-center">
                {invite
                  ? 'Preview invitations for ' +
                    Array.from({ length: contacts }, (_, i) =>
                      String(summary?.get('email' + i)),
                    ).join(', ')
                  : buyer + ' will be asked to accept your link request.'}{' '}
                Track progress on your Buyers page.
              </p>
              <ol className="lp-box list-decimal pl-9! grid gap-3">
                {invite ? (
                  <>
                    <li>Activate the email invitation within 14 days.</li>
                    <li>Complete verification and compliance review.</li>
                  </>
                ) : (
                  <li>The buyer accepts your link request.</li>
                )}
                <li>We’ll notify you when you can submit purchase orders.</li>
              </ol>
            </>
          )}
          {step >= 2 && <small>Preview only. Use sample data. No files or emails are sent.</small>}
          <footer className="flex justify-end flex-wrap gap-2">
            {step !== 4 && (
              <button
                type="button"
                className="lp-outline"
                onClick={() => (step ? move(step - 1) : ref.current?.close())}
              >
                {step ? 'Back' : 'Cancel'}
              </button>
            )}
            {step === 1 && blocked && !existing ? (
              <Link href={base + '/support'} className="lp-primary">
                Contact support
              </Link>
            ) : (
              <button disabled={step === 3 && !confirmed} type="submit" className="lp-primary">
                {
                  [
                    'Check platform',
                    existing
                      ? 'Go to buyers'
                      : pending
                        ? 'Add to my list and notify me'
                        : invite
                          ? 'Invite this principal'
                          : 'Continue',
                    'Continue',
                    invite ? 'Send invitation' : 'Send link request',
                    'Done',
                  ][step]
                }
              </button>
            )}
          </footer>
        </form>
      </dialog>
    </>
  );
}
