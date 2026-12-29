import { useRef, type ReactNode } from 'react';
import { usePreview } from './Shell';

export function Hero({
  title,
  description,
  tags,
}: {
  title: string;
  description: string;
  tags: string[];
}) {
  const { icon } = usePreview();
  return (
    <section className="lp-hero">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
        <div className="lp-tags">
          {tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
      <div className="lp-icon">{icon}</div>
    </section>
  );
}
type Block = { title: ReactNode; children?: ReactNode; action?: ReactNode };
export function Card({ title, action, children }: Block) {
  return (
    <section className="lp-card">
      <div className="lp-heading">
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Row({ title, children, action }: Block) {
  return (
    <div className="lp-row">
      <div>
        <strong>{title}</strong>
        {children && <small>{children}</small>}
      </div>
      {action}
    </div>
  );
}
export function Stats({ items }: { items: [string, ReactNode, ReactNode, ReactNode?][] }) {
  return (
    <div className="lp-stats">
      {items.map(([label, value, note, action]) => (
        <section key={label} className="lp-card">
          <span>{label}</span>
          <div>{value}</div>
          <small>{note}</small>
          {action}
        </section>
      ))}
    </div>
  );
}
export function Badge({ text, tone }: { text: string; tone?: string }) {
  return (
    <span
      className="lp-badge"
      data-tone={
        tone ??
        (/Rejected|Failed|Overdue|Cancelled/.test(text)
          ? 'red'
          : /review|funding due|Action/.test(text)
            ? 'amber'
            : /Approved|Verified|Awarded|Resolved|Completed|Accepted|Succeeded/.test(text)
              ? 'green'
              : 'blue')
      }
    >
      {text}
    </span>
  );
}
export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('');
  return (
    <span className="lp-avatar" data-name={initials}>
      {initials}
    </span>
  );
}
export function Table({ heads, rows }: { heads: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="p-5">No matching records.</p>}
    </div>
  );
}
export function Filters({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="lp-filters">
      {options.map((opt) => (
        <button key={opt} aria-pressed={value === opt} onClick={() => onChange(opt)}>
          {opt}
        </button>
      ))}
    </div>
  );
}
export function Bar({ percent }: { percent: number }) {
  return (
    <div className="lp-bar">
      <div style={{ width: percent + '%' }} />
    </div>
  );
}
export function Modal({
  label,
  title,
  children,
  primary = false,
  save,
}: {
  label: string;
  title: string;
  children: ReactNode;
  primary?: boolean;
  save?: (data: FormData) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className={primary ? 'lp-primary' : 'lp-outline'}
        onClick={() => ref.current?.showModal()}
      >
        {label}
      </button>
      <dialog ref={ref}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save?.(new FormData(e.currentTarget));
            e.currentTarget.reset();
            ref.current?.close();
          }}
        >
          <h2>{title}</h2>
          {children}
          {save && (
            <>
              <small>Local preview only. Nothing will be sent.</small>
              <button className="lp-primary">Save preview</button>
            </>
          )}
          <button type="button" onClick={() => ref.current?.close()}>
            Close
          </button>
        </form>
      </dialog>
    </>
  );
}

export function EmptyIcon() {
  const { icon } = usePreview();
  return (
    <div className="lp-empty-icon" aria-hidden>
      {icon}
    </div>
  );
}
export function EmptyState({ title, children, action, foot }: Block & { foot?: string }) {
  return (
    <section className="lp-card lp-empty">
      <EmptyIcon />
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
      {foot && <small>{foot}</small>}
    </section>
  );
}
