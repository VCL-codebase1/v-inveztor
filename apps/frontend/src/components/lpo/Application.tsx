import { sampleFx, previewPayout } from './previewAmounts';
import { useState } from 'react';
import { documents } from './OrderDetail';

const ngn = (value: number) => '₦' + value.toLocaleString('en-US', { maximumFractionDigits: 2 });
function Amounts({
  usd,
  labels,
  order = false,
}: {
  usd: boolean;
  labels: string[];
  order?: boolean;
}) {
  const [value, set] = useState('');
  return (
    <section className="lp-pair">
      {labels.map((label, i) => {
        const active = usd ? i === 0 : i === 1;
        return (
          <label key={label}>
            {label}
            <input
              placeholder="0"
              type="text"
              inputMode="decimal"
              pattern={order ? '(?=.*[1-9])[0-9]+([.][0-9]{1,2})?' : '[0-9]+([.][0-9]{1,2})?'}
              maxLength={13}

              required={active && order}
              name={active && order ? 'amount' : undefined}
              disabled={!active}
              value={
                active
                  ? value
                  : value && Number.isFinite(Number(value))
                    ? (Number(value) * (usd ? sampleFx : 1 / sampleFx)).toFixed(2)
                    : ''
              }
              onChange={(e) => set(e.target.value)}
            />
          </label>
        );
      })}
    </section>
  );
}
export function Application({ approved }: { approved: string[] }) {
  const [usd, set] = useState(false);
  const [data, update] = useState<FormData>();
  const { amount, financed, fee, discount, net } = previewPayout(
    Number(data?.get('amount') || 0),
    usd,
  );
  return (
    <>
      <h2>New PO application</h2>
      <p>
        Finance the cost of delivering an order your buyer has already placed. The buyer is asked to
        confirm the purchase order before it is listed for funding.
      </p>
      <aside className="rounded-xl border border-dashed border-teal-400 bg-teal-50 p-5">
        <b>✨ Upload your documents first</b>
        <small className="block">
          Preview only. Use sample files and enter the details manually. Files are not uploaded or
          read.
        </small>
      </aside>
      <h3>
        Documents<small className="block">The package we will check against</small>
      </h3>
      {[
        ...documents,
        'Contract or work order, where applicable',
        'Vendor contribution evidence, where required',
      ].map((doc) => (
        <label key={doc}>
          {doc}
          <input type="file" />
        </label>
      ))}
      <fieldset
        className="grid min-w-0 gap-5"
        onChange={(e) => {
          const values = new FormData(e.currentTarget.form!);
          if (
            !e.currentTarget.querySelector<HTMLInputElement>('[name=amount]')?.validity.valid ||
            values.get('currency') !== (usd ? 'USD' : 'NGN')
          )
            values.delete('amount');
          update(values);
        }}
      >
        <hr />
        <h3>Purchase order details</h3>
        <label>
          Principal/Buyer
          <select name="buyer">
            {approved.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          PO or LPO number
          <input name="number" placeholder="PO-0050" />
        </label>
        <section className="lp-pair">
          <label>
            Issue date
            <input type="date" name="issue" />
          </label>
          <label>
            Expected delivery date
            <input name="due" type="date" required />
          </label>
        </section>
        <label>
          PO or LPO class
          <select>
            <option>Starter (up to ₦20m)</option>
            <option>High-ticket</option>
          </select>
        </label>
        <label>
          PO or LPO currency
          <select name="currency" onChange={(e) => set(e.target.value === 'USD')}>
            <option value="NGN">Naira (₦)</option>
            <option value="USD">US Dollar ($)</option>
          </select>
        </label>
        <Amounts
          key={'order' + usd}
          usd={usd}
          order
          labels={['Amount in dollars ($)', 'Amount in naira (₦), excl. VAT']}
        />
        <label>
          Description of goods or services
          <textarea rows={5} />
        </label>
        <small>Sample conversion rate of ₦1,550 per $1. Financing uses the naira amount.</small>
        <hr />
        <h3>Supplier and cost</h3>
        <label>
          Supplier name
          <input required name="supplier" />
        </label>
        <Amounts
          key={'cost' + usd}
          usd={usd}
          labels={['Estimated execution cost ($)', 'Amount in naira (₦)']}
        />
        <h3>Financing request</h3>
        <label>
          Purpose of financing
          <input defaultValue="Buy packaging materials" />
        </label>
        <Amounts
          key={'request' + usd}
          usd={usd}
          labels={['Amount requested ($)', 'Amount requested in naira (₦)']}
        />
        <label>
          Tenor
          <select defaultValue="60 days" name="terms">
            {[30, 60, 90].map((d) => (
              <option key={d}>{d} days</option>
            ))}
          </select>
        </label>
      </fieldset>
      <hr />
      <h3>What you would receive</h3>
      <section className="lp-pair">
        {Object.entries({
          'PO number': data?.get('number'),
          Principal: data?.get('buyer') || approved[0],
          'Amount (excl. VAT)': ngn(amount),
          'Payment terms': data?.get('terms') || '60 days',
          'Due date': String(data?.get('due') || '')
            .split('-')
            .reverse()
            .join('/'),
        }).map(([k, v]) => (
          <span key={k}>
            <small>{k}</small>
            <code className="block font-bold">{String(v || '—')}</code>
          </span>
        ))}
      </section>
      <section className="lp-box grid gap-2">
        {Object.entries({
          'PO in naira': amount,
          'Financed (80%)': financed,
          'Platform fee (1% + 7.5% VAT)': -fee,
          'Discount (2.85%)': -discount,
          'You would receive': net,
        }).map(([key, v]) => (
          <section
            className="flex justify-between flex-wrap last:border-t last:pt-2 last:font-bold"
            key={key}
          >
            {key}
            <code>
              {v < 0 ? '- ' : ''}
              {ngn(Math.abs(v))}
            </code>
          </section>
        ))}
        {amount > 20000000 && (
          <small className="bg-slate-100 p-2">
            High-ticket PO · Your ticket will be split after approval.
          </small>
        )}
      </section>
      <small className="text-emerald-700!">
        Payout is decided during review. Direct payment to your verified supplier is preferred for
        higher-risk orders. The buyer pays into your Buyer Account.
      </small>
      <label>
        <input type="checkbox" name="declare" /> I confirm the details and documents are accurate.
      </label>
      <label>
        Full name
        <input placeholder="Your full name" name="signature" />
      </label>
    </>
  );
}
