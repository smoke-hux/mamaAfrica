import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request as httpRequest } from 'node:http';
import { mkdtemp, mkdir, writeFile, rm, symlink, unlink, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { createStaticServer } from '../server.js';

const assets = new Map([
  ['index.html', ['<!doctype html><title>Market fixture</title>\n', 'text/html; charset=utf-8']],
  ['src/app.js', ['export const name = "Market";\n', 'text/javascript; charset=utf-8']],
  ['src/store.js', ['export const cart = {};\n', 'text/javascript; charset=utf-8']],
  ['src/products.js', ['export const products = [];\n', 'text/javascript; charset=utf-8']],
  ['src/styles.css', ['body { color: green; }\n', 'text/css; charset=utf-8']]
]);
let fixture;
let root;
let server;
let port;

before(async () => {
  fixture = await mkdtemp('/tmp/mama-africa-server-');
  root = join(fixture, 'project');
  await mkdir(join(root, 'src'), { recursive: true });
  await mkdir(join(root, '.git'));
  await mkdir(join(root, 'artifacts'));
  await mkdir(join(fixture, 'project-private'));
  await Promise.all([
    ...[...assets].map(([path, [body]]) => writeFile(join(root, path), body)),
    ...['server.js', 'package.json', '.git/config', 'artifacts/snapshot.html', 'src/private.js']
      .map((path) => writeFile(join(root, path), 'PRIVATE FIXTURE')),
    writeFile(join(fixture, 'project-private', 'app.js'), 'PRIVATE SIBLING FIXTURE')
  ]);
  server = createStaticServer({ root });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  port = server.address().port;
});

after(async () => {
  if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  if (fixture) await rm(fixture, { recursive: true, force: true });
});

function request(path, { method = 'GET', headers } = {}) {
  return new Promise((resolve, reject) => {
    const request = httpRequest({ hostname: '127.0.0.1', port, path, method, headers, agent: false }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks).toString() }));
    });
    request.setTimeout(5000, () => request.destroy(new Error('HTTP fixture request timed out')));
    request.on('error', reject);
    request.end();
  });
}

test('serves the page and explicit browser assets with accurate content types and lengths', async () => {
  for (const [path, [body, type]] of assets) {
    const result = await request(`/${path}`);
    assert.equal(result.status, 200, path);
    assert.equal(result.body, body, path);
    assert.equal(result.headers['content-type'], type, path);
    assert.equal(Number(result.headers['content-length']), Buffer.byteLength(body), path);
  }
  assert.equal((await request('/')).body, assets.get('index.html')[0]);
  assert.equal((await request('/src/app.js?v=1')).body, assets.get('src/app.js')[0]);
  assert.equal((await request('/%69ndex.html')).status, 200);
});

test('protects HTML and errors while allowing existing fonts, textures, and inline styles', async () => {
  for (const path of ['/', '/missing']) {
    const { headers } = await request(path);
    assert.equal(headers['x-content-type-options'], 'nosniff');
    assert.equal(headers['x-frame-options'], 'DENY');
    assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin');
    const policy = headers['content-security-policy'];
    assert.match(policy, /(?:^|; )script-src 'self'(?:;|$)/);
    assert.match(policy, /script-src-attr 'none'/);
    assert.match(policy, /style-src 'self' 'unsafe-inline' https:\/\/fonts\.googleapis\.com/);
    assert.match(policy, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
    assert.match(policy, /img-src 'self' data:/);
    assert.match(policy, /frame-ancestors 'none'/);
  }
});

test('HEAD returns the GET headers without a body, including missing files', async () => {
  for (const path of ['/', '/src/app.js', '/missing']) {
    const get = await request(path);
    const head = await request(path, { method: 'HEAD' });
    assert.equal(head.status, get.status, path);
    assert.equal(head.headers['content-type'], get.headers['content-type'], path);
    assert.equal(head.headers['content-length'], get.headers['content-length'], path);
    assert.equal(head.body, '', path);
  }
});

test('rejects unsupported methods with the allowed methods', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'TRACE']) {
    const result = await request('/', { method });
    assert.equal(result.status, 405, method);
    assert.equal(result.headers.allow, 'GET, HEAD', method);
    assert.equal(result.body, 'Method not allowed', method);
  }
});

test('does not expose repository files, artifacts, directory indexes, or traversal aliases', async () => {
  const denied = [
    '/server.js', '/package.json', '/.git/config', '/%2egit/config',
    '/artifacts/snapshot.html', '/src/private.js', '/test/store.test.js',
    '/src/', '/src/app.js.map', '/src/app.js.bak', '/src/app.js/', '/index.html/',
    '/../server.js', '/src/../../project-private/app.js', '/src/%2e%2e/server.js',
    '/%2e%2e/index.html', '/src/%2e%2e/index.html', '/src/..%2findex.html',
    '/%252e%252e/server.js', '/src%2f..%2findex.html', '//index.html'
  ];
  for (const path of denied) {
    const result = await request(path);
    assert.equal(result.status, 404, path);
    assert.equal(result.body, 'Not found', path);
  }
});

test('malformed request targets return 400 and do not affect subsequent requests', async () => {
  for (const path of ['/%E0%A4%A', '/%ZZ', '/%00', '/%0a', '/src%5capp.js', 'http://untrusted.invalid/index.html']) {
    const result = await request(path);
    assert.equal(result.status, 400, path);
    assert.equal(result.body, 'Bad request', path);
  }
  assert.equal((await request('/')).status, 200);
  assert.equal((await request('/', { headers: { Host: 'untrusted.invalid:bad-port' } })).status, 200);
});

test('missing public files and directories in their place return 404', async () => {
  const path = join(root, 'src/app.js');
  await unlink(path);
  try {
    assert.equal((await request('/src/app.js')).status, 404);
    await mkdir(path);
    assert.equal((await request('/src/app.js')).status, 404);
  } finally {
    await rm(path, { recursive: true, force: true });
    await writeFile(path, assets.get('src/app.js')[0]);
  }
});

test('public filenames cannot expose private or sibling files through symlinks', async () => {
  const path = join(root, 'src/app.js');
  await unlink(path);
  try {
    for (const target of [join(root, 'server.js'), join(fixture, 'project-private', 'app.js')]) {
      await symlink(target, path);
      const result = await request('/src/app.js');
      assert.equal(result.status, 404, target);
      assert.equal(result.body, 'Not found', target);
      await unlink(path);
    }
  } finally {
    await rm(path, { force: true });
    await writeFile(path, assets.get('src/app.js')[0]);
  }
});

test('a symlinked src directory cannot escape to a sibling with the same path prefix', async () => {
  const path = join(root, 'src');
  const saved = join(root, 'src-original');
  await rename(path, saved);
  try {
    await symlink(join(fixture, 'project-private'), path, 'dir');
    assert.equal((await request('/src/app.js')).status, 404);
  } finally {
    await rm(path, { force: true });
    await rename(saved, path);
  }
});

test('a client disconnect during a streamed response does not stop the server', async () => {
  const path = join(root, 'src/app.js');
  await writeFile(path, 'x'.repeat(2 * 1024 * 1024));
  try {
    await new Promise((resolve, reject) => {
      const client = httpRequest({ hostname: '127.0.0.1', port, path: '/src/app.js', agent: false }, (response) => {
        response.once('data', () => response.destroy());
        response.once('close', resolve);
        response.on('error', reject);
      });
      client.setTimeout(5000, () => client.destroy(new Error('HTTP disconnect test timed out')));
      client.on('error', reject);
      client.end();
    });
    assert.equal((await request('/')).status, 200);
  } finally {
    await writeFile(path, assets.get('src/app.js')[0]);
  }
});
