"use client";

import { useSyncExternalStore } from "react";

/** Portal light/dark preference. Scoped to the portal root, not <html>. */
const KEY = "vi-portal-theme";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function snapshot(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "dark";
  } catch {
    return false;
  }
}

export function usePortalTheme() {
  const isDark = useSyncExternalStore(subscribe, snapshot, () => false);

  const setDark = (next: boolean) => {
    try {
      window.localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      /* noop */
    }
    listeners.forEach((l) => l());
  };

  return { isDark, toggleTheme: () => setDark(!isDark) };
}
