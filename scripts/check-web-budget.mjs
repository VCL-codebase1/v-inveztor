import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { gzipSync } from 'node:zlib';

const page = new URL('http://127.0.0.1:3000/');
const budgets = { js: 250 * 1024, css: 30 * 1024 };
const download = async (url) => {
  const response = await globalThis.fetch(url, {
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(5000),
  });
  assert.ok(response.ok, `HTTP ${response.status} from ${url.pathname}`);
  return Buffer.from(await response.arrayBuffer());
};

const html = (await download(page)).toString('utf8');
const matches = html.matchAll(
  /<(?:script|link)\b[^>]*\b(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g,
);
const assets = new Set(Array.from(matches, (match) => new URL(match[1], page).href));
const totals = { js: 0, css: 0 };
for (const asset of assets) {
  const url = new URL(asset);
  const extension = url.pathname.endsWith('.css') ? 'css' : 'js';
  totals[extension] += gzipSync(await download(url), { level: 9 }).length;
}

for (const [type, limit] of Object.entries(budgets)) {
  const bytes = totals[type];
  assert.ok(bytes > 0, `No first-load ${type} assets found in the homepage`);
  console.log(
    `Homepage ${type.toUpperCase()}: ${(bytes / 1024).toFixed(1)} / ${limit / 1024} KiB gzipped`,
  );
  if (bytes > limit) process.exitCode = 1;
}
