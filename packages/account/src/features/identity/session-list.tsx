'use client';

import { useRef, useState, useTransition } from 'react';
import { revokeMySession } from './actions';

type SessionRow = {
  id: string;
  current: boolean;
  label: string;
  lastSeenAt: string;
  lastActive: string;
};

export function SessionList({ sessions }: { sessions: SessionRow[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  const [selected, setSelected] = useState<SessionRow>();
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  function confirmRevocation(session: SessionRow) {
    setSelected(session);
    setMessage('');
    dialog.current?.showModal();
  }

  function revokeSelected() {
    if (!selected || pending) return;

    startTransition(async () => {
      const { error } = await revokeMySession(selected.id);
      dialog.current?.close();
      setMessage(error ?? 'Session revoked.');
      notice.current?.focus();
    });
  }

  return (
    <>
      <p ref={notice} role="status" className="session-notice" tabIndex={-1}>
        {message}
      </p>
      {sessions.length === 0 ? (
        <p>No sessions on this page.</p>
      ) : (
        <ul className="session-list">
          {sessions.map((session) => (
            <li key={session.id}>
              <strong>{session.label}</strong>
              {session.current && <span className="session-current">Current session</span>}
              <div>
                Last active <time dateTime={session.lastSeenAt}>{session.lastActive}</time>
              </div>
              {!session.current && (
                <button
                  type="button"
                  className="identity-secondary session-revoke"
                  aria-label={`Revoke ${session.label} session last active ${session.lastActive}`}
                  onClick={() => confirmRevocation(session)}
                >
                  Revoke session
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <dialog
        ref={dialog}
        className="session-confirm"
        aria-labelledby="session-confirm-title"
        aria-describedby="session-confirm-description"
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <h2 id="session-confirm-title">Revoke this session?</h2>
        <p id="session-confirm-description">
          {selected?.label} · Last active {selected?.lastActive}. This device will be signed out.
        </p>
        <form action={revokeSelected} className="session-confirm-actions">
          <button
            type="button"
            className="identity-secondary"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending}>
            {pending ? 'Revoking…' : 'Confirm revocation'}
          </button>
        </form>
      </dialog>
    </>
  );
}
