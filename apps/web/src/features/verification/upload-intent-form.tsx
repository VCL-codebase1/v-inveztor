'use client';

import type { components } from '@v-inveztor/contracts';
import { useRef, useState, useTransition, type SubmitEvent } from 'react';
import { createDocumentUploadIntent } from './upload-intent-actions';

const purposes = {
  kyc: 'Verification (KYC)',
  invoice: 'Invoice',
  purchase_order: 'Purchase order',
  supporting_document: 'Supporting document',
} satisfies Record<components['schemas']['DocumentUploadIntentRequest']['purpose'], string>;

const expiry = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export function UploadIntentForm({ profileId }: { profileId: string }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<Awaited<ReturnType<typeof createDocumentUploadIntent>>>(
    {},
  );
  const [pending, startTransition] = useTransition();

  function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || feedback.unconfirmed) return;

    const file = fileInput.current?.files?.item(0);
    if (!file || file.size === 0) {
      setFeedback({ error: 'Select a nonempty file.' });
      return;
    }
    const purpose = new FormData(event.currentTarget).get('purpose');
    const metadata = {
      fileName: file.name,
      contentType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      purpose,
    };
    setFeedback({});
    startTransition(async () => {
      setFeedback(await createDocumentUploadIntent(profileId, metadata));
    });
  }

  if (feedback.intent) {
    const { documentId, expiresAt } = feedback.intent;
    return (
      <section className="organization-details" aria-label="Upload intent receipt">
        <p role="status">Upload intent created. File transfer is on hold.</p>
        <dl>
          <dt>Document reference</dt>
          <dd>{documentId}</dd>
          <dt>Intent expires</dt>
          <dd>
            <time dateTime={expiresAt}>{expiry.format(new Date(expiresAt))} UTC</time>
          </dd>
        </dl>
      </section>
    );
  }

  const disabled = pending || feedback.unconfirmed;
  return (
    <form className="identity-form organization-form" onSubmit={create}>
      <fieldset disabled={disabled}>
        <div>
          <label htmlFor="intent-file">Choose a local file</label>
          <p id="intent-file-help">
            Only its name, type, and size are sent. File transfer is on hold.
          </p>
          <input
            id="intent-file"
            ref={fileInput}
            type="file"
            aria-describedby="intent-file-help"
            required
          />
        </div>
        <div>
          <label htmlFor="intent-purpose">Purpose</label>
          <select id="intent-purpose" name="purpose" defaultValue="" required>
            <option value="">Select a purpose</option>
            {Object.entries(purposes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </fieldset>
      {feedback.error && (
        <p className="identity-error" role="alert">
          {feedback.error}
        </p>
      )}
      <button type="submit" disabled={disabled}>
        {pending ? 'Creating intent…' : 'Create upload intent'}
      </button>
    </form>
  );
}
