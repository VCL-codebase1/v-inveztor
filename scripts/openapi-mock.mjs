import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { serve } from '@hono/node-server';
import { createMockServer } from '@scalar/mock-server';
import document from '../contracts/generated/openapi.json' with { type: 'json' };

const verify = process.argv.includes('--verify');
const host = '127.0.0.1';
const basePath = '/api/v1';
assert.equal(document.servers[0].url, basePath, 'Expected the approved local API base path');

const app = await createMockServer({ document, logger: false });
const server = serve({
  hostname: host,
  port: verify ? 0 : 4010,
  // Mount the mock at the same base path as the real API.
  fetch(request) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(`${basePath}/`)) {
      return new globalThis.Response(null, { status: 404 });
    }
    url.pathname = url.pathname.slice(basePath.length);
    return app.fetch(new globalThis.Request(url, request));
  },
});
await once(server, 'listening');
const origin = `http://${host}:${server.address().port}`;
console.log(`V-Inveztor contract mock listening at ${origin}${basePath}`);

if (verify) {
  try {
    const result = await promisify(execFile)(
      'pnpm',
      [
        'exec',
        'redocly',
        'respect',
        'health.arazzo.yaml',
        '--server',
        `inveztor=${origin}${basePath}`,
      ],
      { timeout: 30_000 },
    );
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    const response = await globalThis.fetch(`${origin}${basePath}/health/ready`, {
      headers: { Prefer: 'code=503' },
      signal: globalThis.AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 503, 'Readiness mock must honor a documented error status');
    await response.body?.cancel();
  } catch (error) {
    if (error.stdout) process.stdout.write(error.stdout);
    if (error.stderr) process.stderr.write(error.stderr);
    throw error;
  } finally {
    server.close();
  }
}
