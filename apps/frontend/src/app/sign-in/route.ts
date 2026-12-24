export function GET(request: Request) {
  const expired = new URL(request.url).searchParams.get('expired') === '1';
  return new Response(null, {
    status: 307,
    headers: { Location: expired ? '/login?expired=1' : '/login' },
  });
}
