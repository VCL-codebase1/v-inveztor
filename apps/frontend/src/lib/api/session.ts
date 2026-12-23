'use client';

/**
 * Client-side auth session.
 *
 * - Access token: memory only (short-lived).
 * - Refresh token: sessionStorage as an INTERIM measure. The contract docs say
 *   refresh tokens must not live in localStorage and the final strategy
 *   (HttpOnly cookie / BFF) is still an open decision - swap this module's
 *   storage when that is settled; nothing else needs to change.
 */

const REFRESH_KEY = 'vi-refresh-token';

let accessToken: string | null = null;
let accessExpiresAt = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export const session = {
  getAccessToken() {
    return accessToken;
  },

  /** True when the access token is missing or about to expire (30s skew). */
  isAccessExpired() {
    return !accessToken || Date.now() >= accessExpiresAt - 30_000;
  },

  getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.sessionStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  },

  set(tokens: { accessToken: string; refreshToken: string; expiresIn: number }) {
    accessToken = tokens.accessToken;
    accessExpiresAt = Date.now() + tokens.expiresIn * 1000;
    try {
      window.sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    } catch {
      /* storage unavailable: session lasts until reload */
    }
    emit();
  },

  clear() {
    accessToken = null;
    accessExpiresAt = 0;
    try {
      window.sessionStorage.removeItem(REFRESH_KEY);
    } catch {
      /* ignore */
    }
    emit();
  },

  hasSession() {
    return Boolean(accessToken || session.getRefreshToken());
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
