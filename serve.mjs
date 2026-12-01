// NEON VOID — a small static file server for playing the game locally.
// Serves only the game/ directory; no build step, no network calls.
// Run: node serve.mjs  (then open http://localhost:8080)

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), 'game');
const port = Number(process.env.PORT || 8080);

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png'
};

async function serveFile(request, response) {
  try {
    const url = new URL(request.url, 'http://localhost');
    let path = normalize(decodeURIComponent(url.pathname));
    if (path === '/' || path === '\\') path = '/index.html';
    const file = join(gameRoot, path);
    if (!file.startsWith(gameRoot)) {
      response.writeHead(403);
      response.end('forbidden');
      return;
    }
    const data = await readFile(file);
    response.writeHead(200, { 'content-type': CONTENT_TYPES[extname(file)] || 'application/octet-stream' });
    response.end(data);
  } catch (error) {
    response.writeHead(404);
    response.end('not found');
  }
}

createServer(serveFile).listen(port, () => {
  console.log('NEON VOID is playing at http://localhost:' + port);
});
