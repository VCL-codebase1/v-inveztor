'use client';

import { useState, type FormEvent } from 'react';
import { DashCard } from '@/components/dashboard/DashCard';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { Pill } from '@/components/ui/Pill';

type Member = {
  email: string;
  role: string;
  status: string;
};

export default function DashboardTeamPage() {
  const [members, setMembers] = useState<Member[]>([
    { email: 'victor.murana@nkiruretail.com', role: 'Admin', status: 'Active' },
    { email: 'amaka.okoye@nkiruretail.com', role: 'Finance/Account manager', status: 'Active' },
    { email: 'chidi.eze@nkiruretail.com', role: 'Procurement manager', status: 'Active' },
    { email: 'tunde.bello@nkiruretail.com', role: 'Store manager', status: 'Invited' },
  ]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Admin');

  function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setMembers((prev) => [...prev, { email: email.trim(), role, status: 'Invited' }]);
    setEmail('');
  }

  return (
    <div className="flex flex-col gap-4.5">
      <div>
        <h1 className="text-[clamp(1.45rem,2.4vw,1.85rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
          Team
        </h1>
        <p className="mt-1.5 text-[0.925rem] leading-snug text-white/80">
          Members of Meridian Capital Ltd. Roles control what each person can do.
        </p>
      </div>

      {members.map((member) => (
        <DashCard
          key={member.email}
          className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start"
        >
          <h2 className="text-[1.15rem] font-semibold text-white">{member.email}</h2>
          <Pill variant="muted">{member.status}</Pill>
        </DashCard>
      ))}

      <div>
        <h2 className="mt-2 text-[0.95rem] font-semibold text-white">Add a member</h2>
        <p className="mt-0.5 text-[0.8rem] text-[#c5d0d8]/80">
          Members of Meridian Capital Ltd. Roles control what each person can do.
        </p>
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleAddMember}>
        <Field label="Email">
          <Input
            tone="dashboard"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label="Role">
          <Select tone="dashboard" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Admin">Admin</option>
            <option value="Finance/Account manager">Finance/Account manager</option>
            <option value="Procurement manager">Procurement manager</option>
            <option value="Store manager">Store manager</option>
          </Select>
        </Field>

        <Button type="submit" variant="accent" size="md" rounded="md" block>
          Add member
        </Button>
      </form>
    </div>
  );
}
