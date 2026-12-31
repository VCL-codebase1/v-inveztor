'use client';
import { financierApiSections } from '@/lib/lpo-financier-sections';
import { WalletActions } from './Actions';
import { Application } from './Application';
import { Suspense, useContext, createContext, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { PortalShell } from '../portal/PortalShell';
import { ProductHeader, ProductSidebar } from '../portal/ProductNavigation';
import * as Icons from '../portal/PortalSidebarIcons';
import { ZurixChat } from '../zurix/ZurixChat';
import { buyers, orders, money, type OrderRow } from './orders';

const links = [
  ['dashboard', 'Dashboard', Icons.DashboardNavIcon],
  ['profile', 'Profile', Icons.ProfileNavIcon],
  ['kyc', 'KYC', Icons.KycNavIcon],
  ['principals', 'Principals', Icons.PrincipalsNavIcon],
  ['purchase-orders', 'Purchase Orders', Icons.InvoicesNavIcon, 'Trading'],
  ['bidding', 'Bidding', Icons.BiddingNavIcon],
  ['financing', 'Financing', Icons.FinancingNavIcon],
  [
    'disputes',
    'Disputes',
    () => (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinejoin="round"
      >
        <path d="M12 3 2 21h20ZM12 9v6m0 2v2" />
      </svg>
    ),
  ],
  ['wallet', 'Accounts & wallet', Icons.AccountsNavIcon, 'Money'],
  ['transactions', 'Transactions', Icons.TransactionsNavIcon],
  [
    'reports',
    'Report',
    () => (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="2"
        opacity=".5"
      >
        <path d="M2 20h20M5 20V9m6 11V3m6 17v-8" />
      </svg>
    ),
    'General',
  ],
  ['documents', 'Documents', Icons.DocumentsNavIcon],
  ['notifications', 'Notifications', Icons.NotificationsNavIcon],
  ['support', 'Support', Icons.SupportNavIcon],
  ['settings', 'Settings', Icons.SettingsNavIcon],
] as const;
const nav = links.map(([key, label, Icon, group]) => ({
  key,
  label,
  group,
  icon: <Icon />,
  href: '/lpo/' + key,
}));
const navByKey = Object.fromEntries(nav.map((item) => [item.key, item]));
const financierNav = [
  ...nav.filter((item) => ['dashboard', 'profile', 'kyc'].includes(item.key)),
  {
    key: 'opportunities',
    label: 'Opportunities',
    group: 'Marketplace',
    icon: <Icons.SearchOpportunitiesIcon />,
  },
  { ...navByKey.bidding!, key: 'bids', label: 'My bids' },
  {
    ...navByKey.financing!,
    key: 'portfolio',
    label: 'Portfolio',
    group: 'Investments',
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v9h9" />
      </svg>
    ),
  },
  { ...navByKey.wallet!, label: 'Wallet' },
  navByKey.transactions!,
  { ...navByKey.disputes!, group: 'General' },
  { ...navByKey.reports!, label: 'Reports', group: undefined },
  ...nav.filter((item) => ['documents', 'notifications', 'support', 'settings'].includes(item.key)),
].map((item) => ({ ...item, href: '/lpo/financier/' + item.key }));
const initial = [
  ...buyers
    .slice(0, 3)
    .map((name, i) => ({ name, status: 'Approved', note: 'Active · ' + [9, 5, 4][i] + ' trades' })),
  {
    name: 'Greenfield Brewers Plc',
    status: 'Under review',
    note: 'KYC submitted · compliance reviewing',
  },
  {
    name: 'Apex Oil & Gas',
    status: 'Invited',
    note: 'Invite sent to procurement@apexoil.com · expires in 2 days',
  },
];
import { useWalletState } from './financier/model';
type Preview = {
  wallet: ReturnType<typeof useWalletState>;
  empty: boolean;
  base: string;
  principals: typeof initial;
  setPrincipals: (items: typeof initial) => void;
  approved: string[];

  levels: Record<string, number>;
  saveLevel: (id: string, level: number) => void;
  splits: Record<string, number>;
  splitOrder: (id: string, parts: number) => void;
  statuses: Record<string, string>;
  changeStatus: (id: string, status: string) => void;
  drafts: OrderRow[];
  read: number[];
  mark: (ids: number[]) => void;
  newOrder: () => void;
  icon: ReactNode;
};
const Context = createContext<Preview | null>(null);
export function usePreview() {
  const ctx = useContext(Context);
  if (!ctx) throw Error('Missing LPO shell');
  return ctx;
}
export function LpoShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const financier = path.split('/')[2] === 'financier';
  const empty =
    (path.split('/')[3] === 'empty' && financier) ||
    path === '/lpo/empty' ||
    path.startsWith('/lpo/empty/');
  return (
    <PreviewShell key={String(empty) + financier + path.endsWith('/api')} empty={empty} path={path}>
      {children}
    </PreviewShell>
  );
}
function PreviewShell({
  empty,
  path,
  children,
}: {
  empty: boolean;
  path: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const financier = path.split('/')[2] === 'financier';
  const items = financier ? financierNav : nav;
  const wallet = useWalletState(empty);
  const base = financier
    ? empty
      ? '/lpo/financier/empty'
      : '/lpo/financier'
    : empty
      ? '/lpo/empty'
      : '/lpo';
  const [principals, setPrincipals] = useState(empty ? [] : initial);
  const approved = principals.filter((p) => p.status === 'Approved').map((p) => p.name);
  const apiMode = path.endsWith('/api');
  const current =
    items.find(
      (item) =>
        item.href ===
        (apiMode
          ? path.slice(0, -4)
          : (financier ? '/lpo/financier' : '/lpo') + path.slice(base.length)),
    ) ?? items[0]!;
  const [read, mark] = useState<number[]>([]);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [splits, setSplits] = useState<Record<string, number>>({});
  const [statuses, update] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<OrderRow[]>([]);
  const [dismissed, dismiss] = useState(false);
  const [error, setError] = useState('');
  const [generation, reset] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const newOrder = () => dialog.current?.showModal();
  const brand = (
    <Link
      href="/products"
      className="grid h-[41px] w-[90px] place-items-center rounded-[7px] bg-white"
    >
      <Image src="/images/products/lpo.svg" width={50} height={14} alt="LPO · All products" />
    </Link>
  );
  const title =
    (
      {
        kyc: 'KYC & verification',
        reports: 'Reports',
        'purchase-orders': 'Purchase orders',
      } as Record<string, string>
    )[current.key] ?? current.label;
  const count = (empty ? 1 : financier ? 3 : 8) - read.length;
  return (
    <Context.Provider
      value={{
        wallet,
        empty,
        base,
        principals,
        setPrincipals,
        approved,
        levels,
        saveLevel: (id, level) => setLevels((old) => ({ ...old, [id]: level })),
        splits,
        splitOrder: (id, parts) => setSplits((old) => ({ ...old, [id]: parts })),
        statuses,
        changeStatus: (id, status) => update((old) => ({ ...old, [id]: status })),
        drafts,
        read,
        mark,
        newOrder,
        icon: current.icon,
      }}
    >
      <div
        className="lpo"
        data-financier={financier}
        data-api={apiMode}
        data-empty={empty}
        data-page={current.key}
      >
        <PortalShell
          key={path}
          initials={apiMode ? 'V' : financier ? 'MC' : 'NR'}
          brand={brand}
          contentClassName="lp-content"
          renderSidebar={(opts) => (
            <ProductSidebar
              brand={brand}
              onClose={opts?.onClose}
              active={base + '/' + current.key + (apiMode ? '/api' : '')}
              items={items
                .filter(
                  (item) =>
                    !apiMode ||
                    (financier
                      ? financierApiSections.includes(item.key)
                      : [
                          'purchase-orders',
                          'financing',
                          'wallet',
                          'transactions',
                          'notifications',
                        ].includes(item.key)),
                )
                .map((item) => ({
                  ...item,
                  href: base + '/' + item.key + (apiMode ? '/api' : ''),
                  badge: !apiMode && item.key === 'notifications' ? Math.min(3, count) : 0,
                }))}
              account={
                apiMode ? (
                  <Link href="/profile">V-Inveztor Account →</Link>
                ) : financier ? (
                  <Link className="fi-account" href={base + '/profile'}>
                    <b>MC</b>
                    <span>
                      Meridian Capital Ltd
                      <br />
                      <small>Financier · corporate</small>
                    </span>
                  </Link>
                ) : (
                  <Link
                    href={base + '/profile'}
                    className="flex items-center gap-[10px] rounded-xl bg-[#e0f5eb] p-3 text-[13px] leading-4 font-semibold text-[#0d2242]"
                  >
                    <span className="grid size-8 place-items-center rounded-full bg-white text-[11px]">
                      NR
                    </span>
                    <span>
                      Nkiru Retail Ltd
                      <br />
                      <span className="text-[12px] font-normal">Vendor</span>
                    </span>
                  </Link>
                )
              }
            />
          )}
          header={
            <ProductHeader
              title={
                financier && ['opportunities', 'portfolio'].includes(current.key) ? (
                  <Suspense fallback={title}>
                    <DetailTitle page={current.key} />
                  </Suspense>
                ) : current.key === 'purchase-orders' ? (
                  <Suspense fallback={title}>
                    <OrderTitle />
                  </Suspense>
                ) : (
                  title
                )
              }
              notifications={apiMode ? undefined : { href: base + '/notifications', count }}
            >
              {financier ? (
                apiMode ? null : (
                  <WalletActions financier header />
                )
              ) : apiMode ? (
                <Link className="lp-primary" href="/lpo/purchase-orders/api?id=new">
                  + New purchase order
                </Link>
              ) : (
                <button className="lp-primary" onClick={newOrder}>
                  + New PO application
                </button>
              )}
            </ProductHeader>
          }
        >
          {apiMode && (
            <div className="flex flex-wrap gap-4 py-2">
              <b>Authenticated API</b>
              <Link href="/credit-assessments">Credit assessments</Link>
              <Link href={financier ? base : '/lpo/purchase-orders'}>Return to preview</Link>
            </div>
          )}
          {children}
        </PortalShell>
        <dialog
          ref={dialog}
          className={approved.length ? 'lp-wide' : 'lp-compact'}
          aria-label={approved.length ? 'New PO application' : 'Add a principal first'}
          onClose={() => {
            setError('');
            reset((v) => v + 1);
          }}
        >
          {!approved.length ? (
            <form method="dialog">
              <h2>Add a principal first</h2>
              <p>
                You can submit a purchase order once you have an approved principal to raise it
                against.
              </p>
              <footer className="flex flex-wrap justify-end gap-2.5">
                <button className="lp-outline">Cancel</button>
                <Link
                  className="lp-primary"
                  href={base + '/principals'}
                  onClick={() => dialog.current?.close()}
                >
                  Go to principals
                </Link>
              </footer>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const number = String(data.get('number')).trim() || 'Draft ' + (drafts.length + 1);
                if ([...drafts, ...orders].some((o) => o.number === number)) {
                  setError('This PO number is already in use.');
                  return;
                }
                if (
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit' &&
                  (!data.has('declare') ||
                    !String(data.get('signature')).trim() ||
                    !String(data.get('number')).trim())
                ) {
                  setError('Enter the PO number and your full name, then confirm the declaration.');
                  return;
                }
                setDrafts([
                  {
                    id: 'draft-' + number,
                    number,
                    buyer: String(data.get('buyer')),
                    supplier: String(data.get('supplier')),
                    amount: money(String(data.get('amount')), String(data.get('currency'))),
                    issue: String(data.get('issue')).split('-').reverse().join('/'),
                    due: String(data.get('due')).split('-').reverse().join('/'),
                    status:
                      (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit'
                        ? 'Under review'
                        : 'Draft',
                  },
                  ...drafts,
                ]);
                e.currentTarget.reset();
                router.push(base + '/purchase-orders');
                dialog.current?.close();
              }}
            >
              <Application key={generation} approved={approved} />
              {error && <p role="alert">{error}</p>}
              <footer className="flex flex-wrap justify-end gap-2">
                <button
                  className="lp-outline"
                  type="button"
                  onClick={() => dialog.current?.close()}
                >
                  Cancel
                </button>
                <button className="lp-outline">Save local draft</button>
                <button value="submit" className="lp-primary">
                  Submit for confirmation
                </button>
              </footer>
            </form>
          )}
        </dialog>
        {!financier && !empty && !dismissed && ['dashboard', 'profile'].includes(current.key) && (
          <div className="lp-tip">
            <button aria-label="Dismiss" className="float-right" onClick={() => dismiss(true)}>
              ×
            </button>
            <b>Hi, I’m ZurixAI</b>
            <br />
            Ask me about fees, documents
            <br /> or bidding.
          </div>
        )}
        <ZurixChat placement="portal" />
      </div>
    </Context.Provider>
  );
}

function DetailTitle({ page }: { page: string }) {
  const detail = useSearchParams().has('number');
  return page === 'portfolio' ? 'Portfolio' : detail ? 'Opportunity' : 'Opportunities';
}
function OrderTitle() {
  const query = useSearchParams();
  return query.get('id') === 'new'
    ? 'New purchase order'
    : query.has('id') || query.has('number')
      ? 'Purchase order details'
      : 'Purchase orders';
}
