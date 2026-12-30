'use client';
import { notFound } from 'next/navigation';
import { Account, Files, inbox } from './Account';
import { Dashboard } from './Dashboard';
import { Market, Bids, Portfolio } from './Market';
import { Wallet, Transactions, Reports } from './Funds';
import { Notifications, Settings, Support, Disputes } from '../General';
export function Financier({ section }: { section: string }) {
  const pages: Record<string, React.ReactNode> = {
    dashboard: <Dashboard />,
    profile: <Account />,
    kyc: <Account kyc />,
    opportunities: <Market />,
    bids: <Bids />,
    portfolio: <Portfolio />,
    wallet: <Wallet />,
    transactions: <Transactions />,
    reports: <Reports />,
    documents: <Files />,
    notifications: <Notifications investor={inbox} />,
    settings: <Settings investor />,
    support: <Support investor />,
    disputes: <Disputes investor />,
  };
  if (!Object.hasOwn(pages, section)) notFound();
  return pages[section];
}
