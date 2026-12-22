import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { apiCors } from '../apps/api/src/middleware/cors.js';

test('credentialed CORS accepts only the configured frontend and handles preflight', () => {
  const middleware = apiCors('https://www.example.com');
  for (const origin of ['https://www.example.com', 'https://untrusted.example']) {
    const headers = {};
    let status;
    middleware(
      { method: 'OPTIONS', headers: { origin } },
      {
        vary() {},
        setHeader(key, value) {
          headers[key] = value;
        },
        sendStatus(value) {
          status = value;
        },
      },
      () => assert.fail('preflight must finish before authentication'),
    );
    assert.equal(status, origin === 'https://www.example.com' ? 204 : 403);
    assert.equal(
      headers['Access-Control-Allow-Origin'],
      origin === 'https://www.example.com' ? origin : undefined,
    );
    assert.equal(
      headers['Access-Control-Allow-Credentials'],
      origin === 'https://www.example.com' ? 'true' : undefined,
    );
  }
});

test('API client uses the configured base, includes cookies, and resolves uploaded media', async () => {
  const source = (await readFile(new URL('../apps/web/src/lib/api.js', import.meta.url), 'utf8'))
    .replace("import { notify } from './notifications';", 'const notify = () => {};')
    .replace('import.meta.env.VITE_API_URL', "'https://api.example.com/api/'");
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.example.com/api/catalog/pages');
    assert.equal(options.credentials, 'include');
    return {
      ok: true,
      json: async () => [
        { image: '/uploads/image.jpg', logo: '/logo.svg', link: 'https://other.example/image.jpg' },
      ],
    };
  };
  try {
    const { api } = await import(
      'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
    );
    assert.deepEqual(await api('/catalog/pages'), [
      {
        image: 'https://api.example.com/uploads/image.jpg',
        logo: '/logo.svg',
        link: 'https://other.example/image.jpg',
      },
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Amplify rewrites client routes while leaving API and static files untouched', async () => {
  const { routes } = JSON.parse(
    await readFile(new URL('../amplify.jsonc', import.meta.url), 'utf8'),
  );
  const matches = (path) =>
    Object.keys(routes).some((pattern) => {
      const expression = pattern
        .split('/')
        .map((segment) => (segment.startsWith(':') ? '[^/]+' : segment))
        .join('/');
      return new RegExp('^' + expression + '$').test(path);
    });
  for (const path of ['/events', '/events/', '/admin', '/admin/login', '/pages/coaches'])
    assert.ok(matches(path), path);
  for (const path of [
    '/api/health',
    '/assets/index.js',
    '/assets/index.css',
    '/sw.js',
    '/uploads/image.jpg',
  ])
    assert.equal(matches(path), false, path);
});
