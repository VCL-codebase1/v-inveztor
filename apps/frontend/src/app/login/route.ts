import { redirectToAccount } from '@/lib/account-entry';

export function GET() {
  return redirectToAccount('/sign-in');
}
