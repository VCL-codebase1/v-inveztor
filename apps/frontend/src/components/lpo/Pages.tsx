'use client';
import { notFound } from 'next/navigation';
import { Dashboard } from './Dashboard';
import { Bidding, Financing, Principals, PurchaseOrders } from './Trading';
import { Documents, Kyc, Profile } from './Business';
import { Disputes, Notifications, Settings, Support } from './General';
import { Reports, Transactions, Wallet } from './Money';
const pages = {
  dashboard: Dashboard,
  profile: Profile,
  kyc: Kyc,
  principals: Principals,
  'purchase-orders': PurchaseOrders,
  bidding: Bidding,
  financing: Financing,
  disputes: Disputes,
  wallet: Wallet,
  transactions: Transactions,
  reports: Reports,
  documents: Documents,
  notifications: Notifications,
  support: Support,
  settings: Settings,
};
export { PurchaseOrders };
export { OrderDetail } from './OrderDetail';
export function PreviewPage({
  section,
  buyer,
  number,
  collections,
}: {
  section: string;
  buyer?: string;
  number?: string;
  collections: boolean;
}) {
  if (!Object.hasOwn(pages, section)) notFound();
  const Page = pages[section as keyof typeof pages];
  return <Page buyer={buyer} number={number} collections={collections} />;
}
export { Card, Row, Badge, Hero, Table } from './Ui';
