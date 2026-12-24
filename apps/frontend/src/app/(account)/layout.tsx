import type { ReactNode } from 'react';
import '@v-inveztor/account/styles.css';
import './account.css';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <div className="account-workspace">{children}</div>;
}
