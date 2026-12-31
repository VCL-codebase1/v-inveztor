// Keep account data out of Cache Storage. Only handle failed document loads.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    request.mode !== 'navigate' ||
    url.origin !== self.location.origin ||
    /^\/(api|_next)(\/|$)/.test(url.pathname)
  )
    return;

  event.respondWith(
    fetch(request).catch(
      () =>
        new Response(
          `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Offline | V-Inveztor</title>
    <style>body{font:1rem/1.5 system-ui;margin:15vh auto;padding:2rem;max-width:30rem;color:#172542}a{color:#2a4ab7}</style>
    <strong>V-Inveztor</strong><h1>You're offline</h1>
    <p>Check your connection to access V-Inveztor.</p><a href="">Try again</a></html>`,
          {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
          },
        ),
    ),
  );
});
