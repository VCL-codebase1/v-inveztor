"use client";

import { useState } from "react";
import { DashCard } from "@/components/dashboard/DashCard";
import { Pill, PillButton } from "@/components/ui/Pill";
import { cn } from "@/lib/cn";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  read: boolean;
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "welcome",
    title: "Welcome to V-Inveztor",
    body: "Create an organisation and complete verification to start using products.",
    read: false,
  },
  {
    id: "security",
    title: "Security",
    body: "A new sign in was detected on your account",
    read: false,
  },
  {
    id: "verification",
    title: "Verification",
    body: "Submit your business documents to activate your organisation",
    read: false,
  },
];

export default function DashboardNotificationsPage() {
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);

  function markAsRead(id: string) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  }

  return (
    <div className="flex flex-col gap-4.5">
      <div>
        <h1 className="text-[clamp(1.45rem,2.4vw,1.85rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
          Notifications
        </h1>
      </div>

      {items.map((item) => (
        <DashCard
          key={item.id}
          className={cn(
            "flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start",
            item.read && "opacity-65",
          )}
        >
          <div>
            <h2 className="text-[1.15rem] font-semibold text-white">{item.title}</h2>
            <p className="mt-1 text-[0.825rem] text-[#c5d0d8]/85">{item.body}</p>
          </div>
          {item.read ? (
            <Pill variant="muted">Read</Pill>
          ) : (
            <PillButton onClick={() => markAsRead(item.id)}>Mark as read</PillButton>
          )}
        </DashCard>
      ))}
    </div>
  );
}
