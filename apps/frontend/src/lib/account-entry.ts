import { connection } from 'next/server';

export async function redirectToAccount(path: '/sign-in' | '/sign-up') {
  await connection();
  const configuredOrigin = process.env.ACCOUNT_WEB_ORIGIN;
  const origin = configuredOrigin ? URL.parse(configuredOrigin) : null;
  const isLoopback = origin?.hostname === '127.0.0.1' || origin?.hostname === 'localhost';
  if (
    !origin ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash ||
    (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && isLoopback))
  ) {
    return new Response(null, { status: 404 });
  }
  return Response.redirect(new URL(path, origin), 307);
}
