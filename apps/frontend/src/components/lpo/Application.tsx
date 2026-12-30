import { useState } from 'react';
import { documents } from './OrderDetail';
import { money } from './orders';
export function Application({ approved }: { approved: string[] }) {
  const [currency, set] = useState('NGN');
  const [value, amount] = useState('');
  const [request, finance] = useState('');
  return (
    <>
      <h2>New PO application</h2>
      <p>Preview only. Use sample documents. Nothing is uploaded or submitted.</p>
      <h3>Documents</h3>
      {[
        ...documents,
        'Contract or work order (optional)',
        'Vendor contribution evidence (optional)',
      ].map((doc) => (
        <label key={doc}>
          {doc}
          <input type="file" />
        </label>
      ))}
      <h3>Purchase order details</h3>
      <label>
        Principal / buyer
        <select name="buyer">
          {approved.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>
      <label>
        PO or LPO number
        <input name="number" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Issue date
          <input type="date" name="issue" />
        </label>
        <label>
          Expected delivery date
          <input name="due" type="date" required />
        </label>
      </div>
      <label>
        PO or LPO class
        <select>
          <option>Short term</option>
          <option>Long term</option>
        </select>
      </label>
      <label>
        PO or LPO currency
        <select name="currency" value={currency} onChange={(e) => set(e.target.value)}>
          <option value="NGN">Naira (₦)</option>
          <option value="USD">US Dollar ($)</option>
        </select>
      </label>
      <label>
        Order value ({currency})
        <input
          name="amount"
          inputMode="decimal"
          required
          pattern="[0-9]+([.][0-9]{1,4})?"
          value={value}
          onChange={(e) => amount(e.target.value)}
        />
      </label>
      <label>
        Description of goods or services
        <textarea />
      </label>
      <h3>Supplier and cost</h3>
      <label>
        Supplier name
        <input required name="supplier" />
      </label>
      <label>
        Estimated execution cost ({currency})<input type="number" step="0.01" min="0" />
      </label>
      <h3>Financing request</h3>
      <label>
        Purpose of financing
        <input defaultValue="Buy goods or materials" />
      </label>
      <label>
        Amount requested ({currency})
        <input
          inputMode="decimal"
          pattern="[0-9]+([.][0-9]{1,4})?"
          value={request}
          onChange={(e) => finance(e.target.value)}
        />
      </label>
      <label>
        Tenor
        <select>
          {[30, 60, 90].map((d) => (
            <option key={d}>{d} days</option>
          ))}
        </select>
      </label>
      <h3>Review and declaration</h3>
      {[value, request].map((v, i) => (
        <p key={i}>
          {i ? 'Amount requested' : 'Order value'}{' '}
          <b className="float-right">
            {/^[0-9]+([.][0-9]{1,4})?$/.test(v) ? money(v, currency) : '—'}
          </b>
        </p>
      ))}
      <label>
        <input type="checkbox" name="declare" /> I confirm the details and documents are accurate.
      </label>
    </>
  );
}
