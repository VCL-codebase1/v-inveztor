"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed external store.
 * - SSR / first paint always renders `initial` (hydration safe)
 * - after mount the persisted value is read and subscribers are notified
 * - snapshots are referentially stable, so `useSyncExternalStore` never loops
 *
 * This is the FE-only stand-in for the API layer; swap the read/write calls for
 * real requests when the backend lands.
 */
export function createPersistentStore<T extends object>(
  key: string,
  initial: T,
  version = 1,
) {
  let cachedRaw: string | null | undefined;
  let cachedValue: T = initial;
  const listeners = new Set<() => void>();

  function read(): T {
    if (typeof window === "undefined") return initial;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return cachedValue;
    }
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    if (!raw) {
      cachedValue = initial;
      return cachedValue;
    }
    try {
      const parsed = JSON.parse(raw) as { v?: number; data?: T };
      cachedValue =
        parsed && parsed.v === version && parsed.data
          ? { ...initial, ...parsed.data }
          : initial;
    } catch {
      cachedValue = initial;
    }
    return cachedValue;
  }

  function emit() {
    listeners.forEach((l) => l());
  }

  function set(next: T | ((prev: T) => T)) {
    const prev = read();
    const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    const raw = JSON.stringify({ v: version, data: value });
    cachedRaw = raw;
    cachedValue = value;
    try {
      window.localStorage.setItem(key, raw);
    } catch {
      /* storage full / blocked: keep in-memory value */
    }
    emit();
  }

  function reset() {
    cachedRaw = undefined;
    cachedValue = initial;
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* noop */
    }
    emit();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useStore(): T {
    return useSyncExternalStore(subscribe, read, () => initial);
  }

  return { useStore, get: read, set, reset };
}

const noopSubscribe = () => () => {};

/** false on the server and during hydration, true once the client has mounted. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
