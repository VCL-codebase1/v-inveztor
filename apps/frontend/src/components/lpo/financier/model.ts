import { useState, useCallback } from 'react';
export type Bid = { amount: number; rate: number; hold: number; rank: string };
export function useWalletState(empty: boolean) {
  const [credits, credit] = useState<number[]>([]);
  const [active, update] = useState<Record<string, Bid>>(
    empty ? {} : { 'PO-0041': { amount: 1440000, rate: 2.6, hold: 2700000, rank: '2 of 3' } },
  );
  const balance = credits.reduce((a, b) => a + b, empty ? 0 : 12500000);
  const held = Object.values(active).reduce((a, b) => a + b.hold, 0);
  return {
    balance,
    held,
    available: balance - held,
    active,
    credits,
    deposit: useCallback((amount: number) => credit((old) => [amount, ...old]), []),
    place: (id: string, bid: Bid) => update((old) => ({ ...old, [id]: bid })),
  };
}

export const ngn = (n: number) => '₦' + n.toLocaleString('en-US');
export const numeric = (s: string) => Number(s.replace(/[₦,+]/g, ''));
export const earnings = (amount: number, rate: number) => Math.round(amount * rate) / 100;
