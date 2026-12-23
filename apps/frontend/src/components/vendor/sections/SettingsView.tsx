'use client';

import { useState } from 'react';
import { toast } from '@/lib/portal/toast';
import { cn } from '@/lib/cn';
import { SectionCard, formatDateTime } from './SectionUi';

const PREFERENCES = [
  { id: 'bids', label: 'New bids on my invoices', hint: 'Email and in-app' },
  { id: 'principal', label: 'Principal confirmations and rejections', hint: 'Email and in-app' },
  { id: 'payments', label: 'Disbursements and repayments', hint: 'Email, SMS and in-app' },
  { id: 'compliance', label: 'Compliance and document reviews', hint: 'Email' },
  { id: 'product', label: 'Product news', hint: 'Email' },
];

const SESSIONS = [
  {
    id: 's1',
    device: 'Chrome on macOS',
    location: 'Lagos, NG',
    lastActive: '2026-12-23T11:30:00Z',
    current: true,
  },
  {
    id: 's2',
    device: 'Safari on iPhone',
    location: 'Lagos, NG',
    lastActive: '2026-12-22T19:04:00Z',
    current: false,
  },
  {
    id: 's3',
    device: 'Edge on Windows',
    location: 'Abuja, NG',
    lastActive: '2026-12-15T08:22:00Z',
    current: false,
  },
];

function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn(
        'relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors',
        on ? 'bg-[#4DB69D]' : 'bg-slate-300 dark:bg-slate-700',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
          on ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  );
}

export function SettingsView() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    bids: true,
    principal: true,
    payments: true,
    compliance: true,
    product: false,
  });
  const [twoFactor, setTwoFactor] = useState(true);
  const [sessions, setSessions] = useState(SESSIONS);

  return (
    <div className="flex flex-col gap-6 pb-6">
      <SectionCard title="Security">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          <li className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <p className="text-xs font-bold text-[#0B1526] dark:text-white">
                Two-factor authentication
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                Authenticator app · required for withdrawals
              </p>
            </div>
            <Toggle
              on={twoFactor}
              label="Two-factor authentication"
              onChange={(v) => {
                setTwoFactor(v);
                toast.info(v ? 'Two-factor turned on' : 'Two-factor turned off');
              }}
            />
          </li>
          {[
            { label: 'Password', hint: 'Last changed 12 Oct 2026', action: 'Change' },
            { label: 'Transaction PIN', hint: 'Used to approve payouts', action: 'Reset' },
          ].map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="text-xs font-bold text-[#0B1526] dark:text-white">{row.label}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">{row.hint}</p>
              </div>
              <button
                type="button"
                onClick={() => toast.info(`${row.label} change is not wired in the demo`)}
                className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold text-[#0D2242] ring-1 ring-[#0D2242]/30 hover:bg-slate-50 dark:text-[#4DB69D]"
              >
                {row.action}
              </button>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Notification preferences">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {PREFERENCES.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="text-xs font-bold text-[#0B1526] dark:text-white">{p.label}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">{p.hint}</p>
              </div>
              <Toggle
                on={prefs[p.id] ?? false}
                label={p.label}
                onChange={(v) => setPrefs((prev) => ({ ...prev, [p.id]: v }))}
              />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Active sessions">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="text-xs font-bold text-[#0B1526] dark:text-white">
                  {s.device}
                  {s.current ? (
                    <span className="ml-2 text-[11px] font-semibold text-[#16A34A]">
                      This device
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                  {s.location} · last active {formatDateTime(s.lastActive)}
                </p>
              </div>
              {!s.current ? (
                <button
                  type="button"
                  onClick={() => {
                    setSessions((prev) => prev.filter((x) => x.id !== s.id));
                    toast.success(`Signed out ${s.device}`);
                  }}
                  className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                >
                  Sign out
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
