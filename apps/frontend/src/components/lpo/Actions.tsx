import { useState } from 'react';
import { TopUp } from './financier/TopUp';
import { usePreview } from './Shell';
import { Modal } from './Ui';

export function Pin({
  label = 'Transaction PIN',
  name,
  code = false,
}: {
  label?: string;
  name?: string;
  code?: boolean;
}) {
  const length = code ? 6 : 4;
  return (
    <label>
      {label}
      <input
        required
        name={name}
        type="password"
        autoComplete="new-password"
        inputMode="numeric"
        pattern={'[0-9]{' + length + '}'}
        maxLength={length}
      />
    </label>
  );
}
export function BankChange() {
  const [bank, set] = useState('');
  return (
    <>
      <Modal
        label="Change"
        title="Change bank account"
        submit="Confirm change"
        save={(d) => set(String(d.get('bank')) + ' ••' + String(d.get('account')).slice(-4))}
        next={{
          action: 'Continue',
          title: 'Confirm it’s you',
          fields: (
            <>
              <p>Enter your transaction PIN and the 6-digit code sent to your registered email.</p>
              <Pin />
              <Pin code label="One-time code" />
            </>
          ),
        }}
      >
        <p className="rounded-xl bg-amber-100 p-3 text-amber-700!">
          Withdrawals go to this account. For your protection we’ll ask for your PIN and a one-time
          code, notify your representative and log this change.
        </p>
        <label>
          Bank
          <select name="bank">
            {['Zenith Bank', 'Access Bank', 'GTBank', 'First Bank'].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Account number
          <input
            name="account"
            placeholder="10 digits"
            required
            inputMode="numeric"
            maxLength={10}
            pattern="[0-9]{10}"
          />
        </label>
      </Modal>
      {bank && <small>Preview change to {bank}</small>}
    </>
  );
}
export function SecurityChange({ pin = false }: { pin?: boolean }) {
  const [saved, set] = useState(false);
  return (
    <>
      <Modal
        label={pin ? 'Change PIN' : 'Change'}
        title={pin ? 'Change transaction PIN' : 'Change password'}
        submit="Save"
        save={() => set(true)}
      >
        {pin ? (
          <>
            <p>Confirm with your current PIN and the 6-digit code from your phone.</p>
            <Pin label="Current PIN" />
            <Pin code label="One-time code" />
            <Pin name="new" label="New PIN" />
            <Pin name="confirm" label="Confirm new PIN" />
          </>
        ) : (
          <>
            <p>Use at least 8 characters.</p>
            {['Current password', 'New password', 'Confirm new password'].map((label, i) => (
              <label key={label}>
                {label}
                <input
                  type="password"
                  autoComplete="new-password"
                  name={i === 1 ? 'new' : i === 2 ? 'confirm' : undefined}
                  minLength={i ? 8 : 1}
                  required
                />
              </label>
            ))}
          </>
        )}
      </Modal>
      {saved && <small>Preview complete</small>}
    </>
  );
}
export function WalletActions({
  financier = false,
  header = false,
}: {
  financier?: boolean;
  header?: boolean;
}) {
  const { empty } = usePreview();
  const [note, set] = useState('');
  return (
    <div className={header ? 'fi-top' : 'mt-2 flex flex-wrap gap-2'}>
      {financier ? (
        <TopUp label={header ? '+ Top up wallet' : 'Top up'} />
      ) : (
        <Modal
          primary
          label={header ? '+ Top up wallet' : 'Top up'}
          title="Top up your wallet"
          submit="I have sent it"
          save={(d) => set(d.has('fail') ? 'Top-up failed' : 'Top-up pending')}
        >
          <p>
            Send money from your{' '}
            {financier
              ? 'GTBank Operational Account (••3321)'
              : 'Access Bank Operational Account (••6789)'}{' '}
            to your wallet account.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <small>Wallet account number</small>Demo only
            </div>
            <div>
              <small>Account name</small>V-Inveztor L/PO ·{' '}
              {financier ? 'Meridian Capital Ltd' : 'Nkiru Retail'}
            </div>
          </div>
          <label>
            Amount you are sending (₦)
            <input type="number" min="1" required defaultValue="3000000" />
          </label>
          <label className="mt-4 font-normal! text-slate-400">
            <input type="checkbox" name="fail" /> Design preview · simulate a failed top-up
          </label>
        </Modal>
      )}
      {!header && !(financier && empty) && (
        <Modal
          label="Withdraw"
          title="Withdraw to bank"
          submit="Confirm withdrawal"
          save={(d) => set(d.has('fail') ? 'Withdrawal failed' : 'Withdrawal pending')}
        >
          <p>
            To{' '}
            {financier
              ? 'GTBank ••3321 · available ₦9,800,000'
              : 'Access Bank ••6789 · available ₦2,750,000'}
          </p>
          <label>
            Amount (₦)
            <input
              type="number"
              min="1"
              max={financier ? 9800000 : 2750000}
              required
              defaultValue="500000"
            />
          </label>
          <fieldset className="flex justify-center gap-2">
            <legend className="mb-2 w-full text-center font-bold">
              Enter your 4-digit transaction PIN
            </legend>
            {[1, 2, 3, 4].map((i) => (
              <input
                key={i}
                aria-label={'PIN digit ' + i}
                className="h-14 w-12! text-center"
                type="password"
                autoComplete="new-password"
                inputMode="numeric"
                maxLength={1}
                required
                pattern="[0-9]"
                onInput={(e) => {
                  if (e.currentTarget.validity.valid)
                    (e.currentTarget.nextElementSibling as HTMLInputElement | null)?.focus();
                }}
              />
            ))}
          </fieldset>
          <label className="mt-4 font-normal! text-slate-400">
            <input type="checkbox" name="fail" /> Design preview · simulate a failed payout
          </label>
        </Modal>
      )}
      {!financier && <BankChange />}
      {note && <small role="status">Preview · {note}</small>}
    </div>
  );
}
