"use client";

import { useState } from "react";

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
    <div className="dash-stack">
      <div className="dash__header" style={{ marginBottom: 0 }}>
        <h1 className="dash__title">Notifications</h1>
      </div>

      {items.map((item) => (
        <div
          key={item.id}
          className="dash-card dash-card--beam dash-banner"
          style={{ marginBottom: 0, opacity: item.read ? 0.65 : 1 }}
        >
          <div className="dash-card__inner">
            <h2>{item.title}</h2>
            <p>{item.body}</p>
          </div>
          <div className="dash-card__inner">
            {item.read ? (
              <span className="dash-pill dash-pill--muted">Read</span>
            ) : (
              <button
                type="button"
                className="dash-pill dash-pill--action"
                onClick={() => markAsRead(item.id)}
              >
                Mark as read
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
