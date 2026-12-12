import { Client } from 'pg';

const client = new Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query(`
    BEGIN;
    GRANT SELECT ON public.foundation_metadata TO inveztor_app;
    GRANT SELECT, INSERT, UPDATE ON public.identity_users, public.identity_sessions
      TO inveztor_app;
    GRANT SELECT, INSERT ON public.identity_refresh_token_history TO inveztor_app;
    GRANT SELECT, INSERT, UPDATE ON public.identity_password_reset_requests TO inveztor_app;
    GRANT SELECT, UPDATE ON public.identity_password_reset_tokens, public.identity_email_verification_tokens
      TO inveztor_app;
    GRANT INSERT ON public.identity_verification_resend_requests, public.identity_audit_events
      TO inveztor_app;
    GRANT USAGE ON SEQUENCE public.identity_audit_events_id_seq TO inveztor_app;
    COMMIT;
  `);
} catch {
  console.error('Failed to apply the staging API database grants.');
  process.exitCode = 1;
} finally {
  await client.end();
}
