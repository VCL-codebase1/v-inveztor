'use client';

import { useState } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalSettingsState } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';
import { PrincipalHeroBanner, StatusPill } from './PrincipalUi';

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors',
        checked ? 'bg-portal-navy' : 'bg-slate-300 dark:bg-slate-700',
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </button>
  );
}

const NOTIFICATION_TOGGLES: { key: keyof PrincipalSettingsState; label: string }[] = [
  { key: 'emailChannel', label: 'Email' },
  { key: 'smsChannel', label: 'SMS' },
  { key: 'inAppChannel', label: 'In-app' },
  { key: 'newInvoicesNotice', label: 'New invoices to confirm' },
  { key: 'paymentRemindersNotice', label: 'Payment reminders' },
  { key: 'vendorLinkRequestsNotice', label: 'Vendor link requests' },
  { key: 'latePaymentNotices', label: 'Late payment notices' },
];

export function PrincipalSettingsView() {
  const { settings, sessions, toggleSetting, signOutSession, signOutOtherSessions } =
    usePrincipalPortal();
  const [passwordOpen, setPasswordOpen] = useState(false);

  const activeChannelsCount = [
    settings.emailChannel,
    settings.smsChannel,
  ].filter(Boolean).length;

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Settings"
        subtitle="Control how and when we reach you, and keep your account secure."
        pills={[
          settings.twoFactorEnabled ? 'Two-factor on' : 'Two-factor off',
          `${activeChannelsCount} channels`,
        ]}
        icon={
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" y1="21" x2="4" y2="14" />
            <line x1="4" y1="10" x2="4" y2="3" />
            <line x1="12" y1="21" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12" y2="3" />
            <line x1="20" y1="21" x2="20" y2="16" />
            <line x1="20" y1="12" x2="20" y2="3" />
            <line x1="1" y1="14" x2="7" y2="14" />
            <line x1="9" y1="8" x2="15" y2="8" />
            <line x1="17" y1="16" x2="23" y2="16" />
          </svg>
        }
      />

      {/* Notifications */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Notifications</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {NOTIFICATION_TOGGLES.map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <span className="text-[13px] font-semibold text-[#0B1526] dark:text-white">
                {row.label}
              </span>
              <ToggleSwitch
                checked={settings[row.key]}
                label={row.label}
                onChange={() => {
                  toggleSetting(row.key);
                  toast.info(`${row.label} preference updated`);
                }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Security */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Security</h3>
        </div>
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">Password</p>
            <p className="mt-0.5 text-xs text-[#64748B]">Last changed 60 days ago</p>
          </div>
          <button
            type="button"
            onClick={() => setPasswordOpen(true)}
            className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            Change
          </button>
        </div>
      </section>

      {/* Login & session security */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Login &amp; session security</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">
                Two-factor authentication
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {settings.twoFactorEnabled ? 'On' : 'Off'}
              </p>
            </div>
            <ToggleSwitch
              checked={settings.twoFactorEnabled}
              label="Two-factor authentication"
              onChange={() => toggleSetting('twoFactorEnabled')}
            />
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">Login alerts</p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Email and SMS when a new device signs in
              </p>
            </div>
            <ToggleSwitch
              checked={settings.loginAlertsEnabled}
              label="Login alerts"
              onChange={() => toggleSetting('loginAlertsEnabled')}
            />
          </div>
        </div>
      </section>

      {/* Active sessions */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Active sessions</h3>
          <button
            type="button"
            onClick={() => {
              signOutOtherSessions();
              toast.success('Signed out of all other sessions');
            }}
            className="cursor-pointer text-xs font-bold text-[#0B1526] hover:underline dark:text-slate-300"
          >
            Sign out all others
          </button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {sessions.map((ses) => (
            <div key={ses.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">
                  {ses.device}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">{ses.location}</p>
              </div>
              {ses.isCurrent ? (
                <StatusPill label="This device" tone="green" />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    signOutSession(ses.id);
                    toast.info(`Signed out ${ses.device}`);
                  }}
                  className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  Sign out
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change password"
      >
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          We will email a password reset link to your registered signatory.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setPasswordOpen(false)}
            className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              toast.success('Password reset link sent');
              setPasswordOpen(false);
            }}
            className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
          >
            Send reset link
          </button>
        </div>
      </Modal>
    </div>
  );
}
