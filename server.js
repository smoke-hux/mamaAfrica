import { createServer } from 'node:http';
import { realpathSync } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
// Deliberately list browser assets: new files in the repository stay private.
const publicFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/src/app.js', ['src/app.js', 'text/javascript; charset=utf-8']],
  ['/src/store.js', ['src/store.js', 'text/javascript; charset=utf-8']],
  ['/src/products.js', ['src/products.js', 'text/javascript; charset=utf-8']],
  ['/src/styles.css', ['src/styles.css', 'text/css; charset=utf-8']]
]);
const securityHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "script-src-attr 'none'",
    // Product gradients use style attributes; the stylesheet imports Google Fonts.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ')
};

function sendError(request, response, status, message, headers = {}) {
  response.writeHead(status, {
    ...securityHeaders,
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(message),
    ...headers
  });
  response.end(request.method === 'HEAD' ? undefined : message);
}

export function createStaticServer({ root = projectRoot } = {}) {
  const directory = realpathSync(root);

  return createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendError(request, response, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
      return;
    }

    let pathname;
    try {
      // Parse origin-form paths without trusting Host or normalizing dot segments.
      if (!request.url?.startsWith('/')) throw new URIError('Invalid request target');
      pathname = decodeURIComponent(request.url.split('?', 1)[0]);
      if (/[\u0000-\u001f\u007f\\]/.test(pathname)) throw new URIError('Invalid path');
    } catch {
      sendError(request, response, 400, 'Bad request');
      return;
    }

    const asset = publicFiles.get(pathname);
    if (!asset) {
      sendError(request, response, 404, 'Not found');
      return;
    }

    let file;
    try {
      const filePath = resolve(directory, asset[0]);
      // Also reject symlinks to private files inside the project, not only escapes.
      if (await realpath(filePath) !== filePath) {
        sendError(request, response, 404, 'Not found');
        return;
      }
      file = await open(filePath, 'r');
      const metadata = await file.stat();
      if (!metadata.isFile()) {
        await file.close();
        file = undefined;
        sendError(request, response, 404, 'Not found');
        return;
      }
      if (response.destroyed) {
        await file.close();
        return;
      }

      response.writeHead(200, {
        ...securityHeaders,
        'Content-Type': asset[1],
        'Content-Length': metadata.size
      });
      if (request.method === 'HEAD') {
        await file.close();
        file = undefined;
        response.end();
        return;
      }

      const stream = file.createReadStream();
      file = undefined; // The stream owns and closes the descriptor from here.
      await pipeline(stream, response);
    } catch (error) {
      await file?.close().catch(() => {});
      if (response.destroyed) return;
      if (response.headersSent) {
        response.destroy();
        return;
      }
      const missing = ['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM', 'ELOOP'].includes(error.code);
      sendError(request, response, missing ? 404 : 500, missing ? 'Not found' : 'Internal server error');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('PORT must be an integer between 0 and 65535');
  }
  const server = createStaticServer();
  server.on('error', (error) => {
    console.error(`Unable to start Mama Africa Market: ${error.code ?? 'server error'}`);
    process.exitCode = 1;
  });
  server.listen(port, process.env.HOST || '127.0.0.1', () => {
    const address = server.address();
    const host = address.family === 'IPv6' ? `[${address.address}]` : address.address;
    console.log(`Mama Africa Market is ready at http://${host}:${address.port}`);
  });
}
