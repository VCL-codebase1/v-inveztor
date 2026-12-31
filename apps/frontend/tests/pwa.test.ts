import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';
import manifest from '../src/app/manifest';

it('ships the declared install icons at their advertised sizes', () => {
  for (const icon of manifest().icons ?? []) {
    const png = readFileSync('public' + icon.src);
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
  }
});

it('only substitutes offline HTML for failed same-origin page loads', async () => {
  const addEventListener = vi.fn();
  const origin = 'https://example.test';
  const fetch = vi.fn().mockRejectedValue(new Error('Offline'));
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    self: { location: { origin }, addEventListener },
    fetch,
    Response,
    URL,
  });
  const handle = addEventListener.mock.calls[0]![1];
  const respondWith = vi.fn();
  const request = { method: 'GET', mode: 'navigate', url: origin + '/login' };
  for (const override of [
    { method: 'POST' },
    { mode: 'cors' },
    { url: origin + '/api/me' },
    { url: 'https://other.test/' },
  ]) {
    handle({ request: { ...request, ...override }, respondWith });
  }
  expect(respondWith).not.toHaveBeenCalled();
  handle({ request, respondWith });
  const offline = await respondWith.mock.calls[0]![0];
  expect(offline.status).toBe(503);
  expect(await offline.text()).toContain('Try again');
  const denied = new Response(null, { status: 403 });
  fetch.mockResolvedValueOnce(denied);
  handle({ request, respondWith });
  expect(await respondWith.mock.calls[1]![0]).toBe(denied);
});
