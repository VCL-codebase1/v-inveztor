import { connection } from 'next/server';
import { accountDestination } from '@/lib/sign-in-destination';

export async function GET(request: Request) {
  await connection();
  const destination = accountDestination(
    '/forgot-password',
    request.headers.get('host'),
    process.env.ACCOUNT_WEB_ORIGIN,
  );
  return new Response(null, { status: 307, headers: { Location: destination } });
}
