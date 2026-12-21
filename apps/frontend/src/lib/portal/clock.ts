"use client";

import { useSyncExternalStore } from "react";

/*
  Client-only clock helpers.
  With Cache Components, reading the current time while prerendering is blocked,
  so everything time-based goes through useSyncExternalStore: the server snapshot
  is a constant and the real value is read on the client only.
*/

const noopSubscribe = () => () => {};

function todayLabel(): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export function useTodayLabel(): string {
  return useSyncExternalStore(noopSubscribe, todayLabel, () => "");
}

function recentMonths(count: number): string {
  const now = new Date();
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(d.toLocaleDateString("en-US", { month: "short" }));
  }
  return out.join(",");
}

const PLACEHOLDER_MONTHS = ["", "", "", "", "", "", "", ""];

/** The last `count` month labels ending on the current month (8 by default). */
export function useRecentMonths(count = 8): string[] {
  const joined = useSyncExternalStore(
    noopSubscribe,
    () => recentMonths(count),
    () => "",
  );
  return joined ? joined.split(",") : PLACEHOLDER_MONTHS.slice(0, count);
}
