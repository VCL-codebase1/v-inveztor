'use client';
import { notFound } from 'next/navigation';
import { Account, Files, inbox } from './Account';
import { Dashboard } from './Dashboard';
import { Market, Bids, Portfolio } from './Market';
import { Wallet, Transactions, Reports } from './Funds';
import { Notifications, Settings, Support, Disputes } from '../General';
import { OpportunityDetail, Investment } from './Details';
import { usePreview } from '../Shell';
export function Financier({
  section,
  number,
  live,
}: {
  section: string;
  number?: string;
  live: boolean;
}) {
  const { empty } = usePreview();
  if (number && section === 'opportunities')
    return <OpportunityDetail key={number} id={number} live={live} />;
  if (number && section === 'portfolio' && !empty) return <Investment id={number} />;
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
    notifications: <Notifications investor={empty ? inbox.slice(-1) : inbox} />,
    settings: <Settings investor />,
    support: <Support investor />,
    disputes: <Disputes investor />,
  };
  if (!Object.hasOwn(pages, section)) notFound();
  return pages[section];
}
