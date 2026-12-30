import { useState, useRef, type ReactNode } from 'react';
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
            {heads.map((h, i) => (
              <th key={i}>{h}</th>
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
  disabled,
  wide,
  label,
  title,
  children,
  primary = false,
  save,
  submit = 'Save preview',
  next,
  back = 'Back',
  plain = false,
  version,
  footer,
  cancel,
  reset,
}: {
  disabled?: boolean;
  wide?: boolean;
  label: string;
  title: string;
  children: ReactNode;
  primary?: boolean;
  save?: (data: FormData) => void;
  submit?: string;
  next?: { title: string; fields: ReactNode; action: string };
  back?: string;
  plain?: boolean;
  version?: string;
  footer?: ReactNode;
  cancel?: string;
  reset?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [valid, setValid] = useState(false);
  const [open, setOpen] = useState(false);
  const [second, step] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        className={plain ? '' : primary ? 'lp-primary' : 'lp-outline'}
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={ref}
        className={wide ? 'lp-wide' : ''}
        aria-label={second && next ? next.title : title}
        onClose={() => {
          reset?.();
          setOpen(false);
          step(false);
          setError('');
        }}
      >
        {open && (
          <form
            ref={(form) => {
              if (form) setValid(!form.matches(':invalid'));
            }}
            onInput={(e) => setValid(!e.currentTarget.matches(':invalid'))}
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              if (next && !second) {
                step(true);
                return;
              }
              const d = new FormData(e.currentTarget);
              if (d.has('confirm') && d.get('confirm') !== d.get('new')) {
                setError('The entries do not match.');
                return;
              }
              save?.(d);
              ref.current?.close();
            }}
          >
            <h2>
              {second && next ? next.title : title}{' '}
              {version && <code className="text-sm text-slate-400">{version}</code>}
            </h2>
            {next && (
              <progress className="w-full h-1 accent-teal-500" max={2} value={second ? 2 : 1} />
            )}
            <div className="grid gap-3.5" hidden={second}>
              {children}
            </div>
            {second && next && next.fields}
            {error && <p role="alert">{error}</p>}
            {save && <small>Preview only. Use sample data. Nothing will be sent.</small>}
            <footer className="flex flex-wrap justify-end gap-2.5">
              <button
                className={save || cancel ? 'lp-outline' : 'lp-primary'}
                type="button"
                onClick={() => (second ? step(false) : ref.current?.close())}
              >
                {second ? back : (cancel ?? (save ? 'Cancel' : 'Close'))}
              </button>
              {footer}
              {save && (
                <button className="lp-primary" disabled={!valid} type="submit">
                  {next && !second ? next.action : submit}
                </button>
              )}
            </footer>
          </form>
        )}
      </dialog>
    </>
  );
}

export function ProgressSteps({
  labels,
  completed,
  rejected = false,
}: {
  labels: string[];
  completed: number;
  rejected?: boolean;
}) {
  return (
    <ol className="lp-steps">
      {labels.map((label, i) => (
        <li
          key={label}
          data-state={
            i < completed ? 'done' : i === completed ? (rejected ? 'failed' : 'current') : 'later'
          }
        >
          <span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 3h8l5 5v13H6zM14 3v6h5" />
            </svg>
          </span>
          {label}
        </li>
      ))}
    </ol>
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
