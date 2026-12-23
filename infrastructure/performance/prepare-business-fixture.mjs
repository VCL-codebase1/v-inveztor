import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import pg from 'pg';
import { databaseUrl } from '../../database/scripts/environment.mjs';

const fixturePath = process.env.K6_FIXTURE_PATH;
if (!fixturePath) throw new Error('Set K6_FIXTURE_PATH to the fixture output path');

const userCount = 5;
const verificationTypes = ['identity', 'business', 'address', 'bank_account'];
const digest = (value) => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');

async function seedAccount(client, index) {
  const userId = randomUUID();
  const now = new Date();
  const accessToken = token();
  const refreshToken = token();
  await client.query(
    `INSERT INTO public.identity_users
       (id,email,phone_number,first_name,last_name,password_hash,status,email_verified,created_at,updated_at)
     VALUES ($1,$2,NULL,'Performance',$3,'x','active',true,$4,$4)`,
    [userId, `perf-${randomUUID()}@example.test`, `Fixture${index}`, now.toISOString()],
  );
  await client.query(
    `INSERT INTO public.identity_sessions
       (id,user_id,access_token_digest,refresh_token_digest,access_expires_at,refresh_expires_at,
        created_at,last_seen_at,user_agent,ip_address)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$7,'k6-load-test','127.0.0.1')`,
    [
      randomUUID(),
      userId,
      digest(accessToken),
      digest(refreshToken),
      new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
      new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      now.toISOString(),
    ],
  );
  return { userId, accessToken };
}

async function seedDocument(client, userId) {
  const documentId = randomUUID();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  await client.query(
    `INSERT INTO public.verification_documents
       (id,owner_user_id,subject_type,subject_id,file_name,content_type,size_bytes,
        purpose,upload_token_digest,status,upload_expires_at,created_at,updated_at)
     VALUES ($1,$2,'user',$2,'performance-kyc.pdf','application/pdf',1024,'kyc',$3,'available',$4,$5,$5)`,
    [documentId, userId, digest(token()), expiresAt, now],
  );
  return documentId;
}

const client = new pg.Client({ connectionString: databaseUrl(), connectionTimeoutMillis: 3000 });
try {
  await client.connect();
  await client.query('BEGIN');
  const users = [];
  for (let index = 0; index < userCount; index += 1) {
    const account = await seedAccount(client, index);
    const documents = {};
    for (const verificationType of verificationTypes) {
      documents[verificationType] = await seedDocument(client, account.userId);
    }
    users.push({ ...account, documents });
  }
  await client.query('COMMIT');
  await mkdir(dirname(fixturePath), { recursive: true });
  await writeFile(fixturePath, JSON.stringify({ users }), { mode: 0o600 });
  console.log(
    `Prepared ${users.length} authenticated load-test fixtures with available documents.`,
  );
} catch (error) {
  try {
    await client.query('ROLLBACK');
  } catch {
    // The transaction may never have started.
  }
  console.error(`Failed to prepare the load-test fixture: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
