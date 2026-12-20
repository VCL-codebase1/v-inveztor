import { createHmac, timingSafeEqual } from 'node:crypto';

type CursorScope = {
  namespace: string;
  userId: string;
  status?: string;
};

type CursorPosition = {
  createdAt: string;
  id: string;
};

function signature(key: string, scope: CursorScope, position: string) {
  return createHmac('sha256', key)
    .update(JSON.stringify([scope.namespace, scope.userId, scope.status ?? null, position]))
    .digest('base64url');
}

export function encodeListCursor(key: string, scope: CursorScope, position: CursorPosition) {
  const encoded = Buffer.from(`${position.createdAt}|${position.id}`).toString('base64url');
  return `${encoded}.${signature(key, scope, encoded)}`;
}

export function decodeListCursor(key: string, scope: CursorScope, cursor: string) {
  const [encoded, supplied] = cursor.split('.');
  if (!encoded || !supplied || !/^[A-Za-z0-9_-]{86}\.[A-Za-z0-9_-]{43}$/.test(cursor)) {
    return undefined;
  }
  if (!timingSafeEqual(Buffer.from(supplied), Buffer.from(signature(key, scope, encoded)))) {
    return undefined;
  }
  const [createdAt, id] = Buffer.from(encoded, 'base64url').toString('utf8').split('|');
  return createdAt && id ? { createdAt, id } : undefined;
}
