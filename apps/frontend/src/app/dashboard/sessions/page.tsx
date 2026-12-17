"use client";

import { useState } from "react";

export default function DashboardSessionsPage() {
  const [androidSignedOut, setAndroidSignedOut] = useState(false);

  return (
    <div className="dash-stack">
      <div className="dash__header" style={{ marginBottom: 0 }}>
        <h1 className="dash__title">Active sessions</h1>
        <p className="dash__subtitle">
          Sign out any device you don't recognize
        </p>
      </div>

      <div className="dash-card dash-card--beam dash-banner" style={{ marginBottom: 0 }}>
        <div className="dash-card__inner">
          <h2>This browser</h2>
          <p>Last active: Active now</p>
        </div>
        <div className="dash-card__inner">
          <span className="dash-pill dash-pill--muted">This device</span>
        </div>
      </div>

      {!androidSignedOut ? (
        <div className="dash-card dash-card--beam dash-banner" style={{ marginBottom: 0 }}>
          <div className="dash-card__inner">
            <h2>Chrome on Android</h2>
            <p>Last active: 2 days ago</p>
          </div>
          <div className="dash-card__inner">
            <button
              type="button"
              className="dash-pill dash-pill--action"
              onClick={() => setAndroidSignedOut(true)}
            >
              Sign out device
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}