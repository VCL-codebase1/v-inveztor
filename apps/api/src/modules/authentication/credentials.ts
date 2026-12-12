import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Algorithm, hash } from '@node-rs/argon2';

export const accessLifetimeSeconds = 10 * 60;
const refreshLifetimeSeconds = 7 * 24 * 60 * 60;

export function hashPassword(password: string | Buffer): Promise<string> {
  return hash(password, {
    algorithm: Algorithm.Argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });
}

export function digestToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function accessTokenDigest(authorization: string | undefined): string | undefined {
  const token = /^Bearer +([A-Za-z0-9_-]{43})$/i.exec(authorization ?? '')?.[1];
  return token && digestToken(token);
}

export function issueToken() {
  const value = randomBytes(32).toString('base64url');
  return { value, digest: digestToken(value) };
}

export function issueSession(userId: string, now: Date) {
  const access = issueToken();
  const refresh = issueToken();
  return {
    record: {
      id: randomUUID(),
      user_id: userId,
      access_token_digest: access.digest,
      refresh_token_digest: refresh.digest,
      access_expires_at: new Date(now.getTime() + accessLifetimeSeconds * 1000),
      refresh_expires_at: new Date(now.getTime() + refreshLifetimeSeconds * 1000),
      created_at: now,
    },
    credentials: {
      accessToken: access.value,
      refreshToken: refresh.value,
      tokenType: 'Bearer' as const,
      expiresIn: accessLifetimeSeconds,
    },
  };
}
