import { useRef, useState, useEffect } from 'react';
import { usePreview } from '../Shell';
import { ngn } from './model';
export function TopUp({ label }: { label: string }) {
  const {
    wallet: { deposit },
  } = usePreview();
  const dialog = useRef<HTMLDialogElement>(null);
  const [phase, set] = useState('closed');
  const [amount, change] = useState(3000000);
  const fail = phase === 'failed';
  useEffect(() => {
    if (phase !== 'processing' && phase !== 'declining') return;
    const timer = setTimeout(() => {
      if (phase === 'processing') deposit(amount);
      set(phase === 'processing' ? 'success' : 'failed');
    }, 1800);
    return () => clearTimeout(timer);
  }, [phase, amount, deposit]);
  return (
    <>
      <button
        type="button"
        className="lp-primary"
        onClick={() => {
          set('form');
          dialog.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        onClose={() => set('closed')}
        aria-label="Top up your wallet"
        className={phase === 'processing' || phase === 'declining' ? '' : 'lp-wide'}
      >
        {phase !== 'closed' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (phase === 'form') {
                const data = new FormData(e.currentTarget);
                const value = Number(data.get('amount'));
                change(value);
                set(data.has('fail') ? 'declining' : 'processing');
              } else dialog.current?.close();
            }}
          >
            {phase === 'form' ? (
              <>
                <h2>Top up your wallet</h2>
                <p>
                  Send money from your GTBank Operational Account (••3321). Minimum top-up
                  ₦1,000,000 for corporate investors.
                </p>
                <div className="fi-bank">
                  <div>
                    <small>Wallet account number · Demo only</small>
                    <b>7012345678</b>
                  </div>
                  <div>
                    <small>Account name</small>
                    <b>V-1TFP · Meridian Capital Ltd</b>
                  </div>
                </div>
                <label>
                  Amount you are sending (₦)
                  <input
                    required
                    name="amount"
                    type="number"
                    min="1000000"
                    max="1000000000000"
                    defaultValue={amount}
                  />
                </label>
                <label>
                  <input type="checkbox" name="fail" /> Preview only · simulate a failed top-up
                </label>
                <footer>
                  <button
                    type="button"
                    className="lp-outline"
                    onClick={() => dialog.current?.close()}
                  >
                    Cancel
                  </button>{' '}
                  <button className="lp-primary">Top up now</button>
                </footer>
              </>
            ) : phase === 'processing' || phase === 'declining' ? (
              <>
                <h2>Payment processing</h2>
                <p role="status">Confirming your {ngn(amount)} top-up…</p>
                <progress />
              </>
            ) : (
              <>
                <h2>{fail ? 'Top-up failed' : 'Top-up successful'}</h2>
                <strong className={fail ? 'text-red-600' : 'lp-green'}>{ngn(amount)}</strong>
                <p>
                  TOP-4156 · {fail ? 'Your wallet was not credited.' : 'Added to your wallet.'}{' '}
                  Preview only.
                </p>
                <footer>
                  <button className={fail ? 'lp-outline' : 'lp-primary'}>
                    {fail ? 'Close' : 'Done'}
                  </button>
                  {fail && (
                    <button type="button" className="lp-primary" onClick={() => set('form')}>
                      Try again
                    </button>
                  )}
                </footer>
              </>
            )}
          </form>
        )}
      </dialog>
    </>
  );
}
