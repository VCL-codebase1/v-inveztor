'use client';

import { useState } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import { cn } from '@/lib/cn';
import { PrincipalHeroBanner, StatusPill, VendorAvatar } from './PrincipalUi';

export function PrincipalProfileView() {
  const { profile, team, updateConfirmationEmail, inviteColleague } = usePrincipalPortal();
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState(profile.confirmationEmail);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [colleagueName, setColleagueName] = useState('');
  const [colleagueEmail, setColleagueEmail] = useState('');
  const [colleagueRole, setColleagueRole] = useState('Principal finance officer');

  const handleSaveEmail = () => {
    if (!emailDraft.trim() || !emailDraft.includes('@')) {
      toast.error('Please enter a valid shared email address.');
      return;
    }
    updateConfirmationEmail(emailDraft);
    toast.success('Confirmation email updated');
    setEmailModalOpen(false);
  };

  const handleInvite = () => {
    if (!colleagueName.trim() || !colleagueEmail.includes('@')) {
      toast.error('Enter a valid name and work email.');
      return;
    }
    const permission =
      colleagueRole === 'Principal procurement officer'
        ? 'Verify purchase orders'
        : colleagueRole === 'Principal administrator'
          ? 'Manage principal account'
          : 'Verify invoices and payments';
    inviteColleague({
      name: colleagueName.trim(),
      email: colleagueEmail.trim(),
      role: colleagueRole,
      permission,
    });
    toast.success(`Invitation sent to ${colleagueEmail.trim()}`);
    setColleagueName('');
    setColleagueEmail('');
    setInviteOpen(false);
  };

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Your company profile"
        subtitle="The details compliance verified, and who on your team can act."
        pills={['Principal', profile.howJoined]}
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
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        }
      />

      {/* Verification & How you joined */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-slate-400">
            Verification
          </p>
          <div className="mt-2">
            <StatusPill label="Verified" tone="green" />
          </div>
          <p className="mt-2.5 text-xs text-[#64748B] dark:text-slate-400">
            {profile.verificationDate}
          </p>
        </div>

        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-slate-400">
            How you joined
          </p>
          <p className="font-grotesk mt-2 text-base font-bold text-[#0B1526] dark:text-white">
            {profile.howJoined}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
            {profile.howJoinedNote}
          </p>
        </div>
      </div>

      {/* Company details */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Company details</h3>
        </div>
        <div className="grid grid-cols-1 gap-5 px-5 py-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <p className="text-[11.5px] text-[#64748B]">Legal name</p>
            <p className="mt-1 text-[13px] font-semibold text-[#0B1526] dark:text-white">
              {profile.legalName}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#64748B]">Industry</p>
            <p className="mt-1 text-[13px] font-semibold text-[#0B1526] dark:text-white">
              {profile.industry}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#64748B]">CAC number</p>
            <p className="mt-1 font-mono text-[13px] font-semibold text-[#0B1526] dark:text-white">
              {profile.cacNumber}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#64748B]">Registered address</p>
            <p className="mt-1 text-[13px] font-semibold text-[#0B1526] dark:text-white">
              {profile.registeredAddress}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#64748B]">Confirmation email</p>
            <p className="mt-1 text-[13px] font-semibold break-all text-[#0B1526] dark:text-white">
              {profile.confirmationEmail}
            </p>
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <p className="text-[11.5px] text-[#64748B]">Authorised signatory</p>
            <p className="mt-1 text-[13px] font-semibold text-[#0B1526] dark:text-white">
              {profile.authorisedSignatory}
            </p>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center dark:border-slate-800">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Reminders and confirmation requests go to this shared mailbox.
          </p>
          <button
            type="button"
            onClick={() => {
              setEmailDraft(profile.confirmationEmail);
              setEmailModalOpen(true);
            }}
            className="cursor-pointer self-start rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 sm:self-auto dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            Change email
          </button>
        </div>
      </section>

      {/* Payment instructions */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Payment instructions</h3>
        </div>
        <div className="px-5 py-4">
          <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">
            Designated payment account
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            {profile.designatedAccount}
          </p>
        </div>
        <div className="border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Follow the approved collection instructions on each transaction.
          </p>
        </div>
      </section>

      {/* Your team */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Your team</h3>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            Invite colleague
          </button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {team.map((member) => (
            <div key={member.id} className="flex items-center gap-3 px-5 py-3.5">
              <VendorAvatar initials={member.initials} tone={member.tone} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-[#0B1526] dark:text-white">
                  {member.name} · {member.role}
                </p>
                <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                  {member.email} · {member.permission}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Change email modal */}
      <Modal
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        title="Change confirmation email"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Invoice reminders and confirmation requests are sent to this address.
          </p>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Shared confirmation mailbox
            <input
              type="email"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEmailModalOpen(false)}
              className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEmail}
              className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
            >
              Save email
            </button>
          </div>
        </div>
      </Modal>

      {/* Invite colleague modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite colleague"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Add an authorised team member to your principal account.
          </p>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Full name
            <input
              type="text"
              value={colleagueName}
              onChange={(e) => setColleagueName(e.target.value)}
              placeholder="e.g. Chidi Nwosu"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Work email
            <input
              type="email"
              value={colleagueEmail}
              onChange={(e) => setColleagueEmail(e.target.value)}
              placeholder="chidi@deltalogistics.com"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Role
            <select
              value={colleagueRole}
              onChange={(e) => setColleagueRole(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="Principal finance officer">Principal finance officer</option>
              <option value="Principal procurement officer">Principal procurement officer</option>
              <option value="Principal administrator">Principal administrator</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleInvite}
              className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
            >
              Send invite
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
