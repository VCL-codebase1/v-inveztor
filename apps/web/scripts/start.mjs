import { cpSync } from 'node:fs';

const standalone = new URL('../.next/standalone/apps/web/', import.meta.url);
cpSync(new URL('../public/', import.meta.url), new URL('public/', standalone), { recursive: true });
cpSync(new URL('../.next/static/', import.meta.url), new URL('.next/static/', standalone), {
  recursive: true,
});
process.env.HOSTNAME = '127.0.0.1';
process.env.PORT ??= '3000';
await import(new URL('server.js', standalone));
