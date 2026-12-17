"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";

type Member = {
  email: string;
  role: string;
  status: string;
};

export default function DashboardTeamPage() {
  const [members, setMembers] = useState<Member[]>([
    { email: "you@gmail.com", role: "Admin", status: "Active" },
  ]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Admin");

  function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setMembers((prev) => [...prev, { email: email.trim(), role, status: "Invited" }]);
    setEmail("");
  }

  return (
    <div className="dash-stack">
      <div className="dash__header" style={{ marginBottom: 0 }}>
        <h1 className="dash__title">Team</h1>
        <p className="dash__subtitle">
          Members of Meridian Capital Ltd. Roles control what each person can do.
        </p>
      </div>

      {members.map((member) => (
        <div
          key={member.email}
          className="dash-card dash-card--beam dash-banner"
          style={{ marginBottom: 0 }}
        >
          <div className="dash-card__inner">
            <h2>{member.email}</h2>
          </div>
          <div className="dash-card__inner">
            <span className="dash-pill dash-pill--muted">{member.status}</span>
          </div>
        </div>
      ))}

      <div>
        <h2 className="dash-section-title">Add a member</h2>
        <p className="dash-section-sub">
          Members of Meridian Capital Ltd. Roles control what each person can do.
        </p>
      </div>

      <form className="dash-form" onSubmit={handleAddMember} style={{ marginTop: 0 }}>
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label="Role">
          <Select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Admin">Admin</option>
            <option value="Finance/Account manager">Finance/Account manager</option>
            <option value="Procurement manager">Procurement manager</option>
            <option value="Store manager">Store manager</option>
          </Select>
        </Field>

        <Button type="submit" size="md" rounded="md" block>
          Add member
        </Button>
      </form>
    </div>
  );
}