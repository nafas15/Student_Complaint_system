import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import { handleCasesAndStaffRoutes } from './routes/cases.js';
import { handleGuidelinesRoutes } from './routes/guidelines.js';
import { handleVerificationRoutes } from './routes/verification.js';
import { sendJson } from './utils/http.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '..', 'frontend');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

const PAGE_ROUTES = {
  '/': 'index.html',
  '/welcome': 'index.html',
  '/verify-details': 'verify-details.html',
  '/verify-email': 'verify-email.html'
};

function serveStaticFile(res, pathname) {
  const mapped = PAGE_ROUTES[pathname] || pathname.replace(/^\/+/, '');
  const resolved = path.resolve(FRONTEND_DIR, mapped);

  if (!resolved.startsWith(FRONTEND_DIR + path.sep) && resolved !== FRONTEND_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(resolved).pipe(res);
  });
}

export function createAppServer() {
  initDatabase();

  return http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = parsedUrl.pathname;

      if (pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, { status: 'ok' });
        return;
      }

      if (pathname.startsWith('/api/')) {
        if (await handleVerificationRoutes(req, res, pathname)) return;
        if (handleGuidelinesRoutes(req, res, pathname, parsedUrl.searchParams)) return;
        if (await handleCasesAndStaffRoutes(req, res, pathname, parsedUrl.searchParams)) return;
        sendJson(res, 404, { error: 'API endpoint not found.' });
        return;
      }

      if (req.method === 'GET' || req.method === 'HEAD') {
        serveStaticFile(res, pathname);
        return;
      }

      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
    } catch (error) {
      if (error.message === 'INVALID_JSON') {
        sendJson(res, 400, { error: 'Invalid JSON request body.' });
        return;
      }
      if (error.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Request payload is too large.' });
        return;
      }
      console.error('Server error:', error);
      sendJson(res, 500, { error: 'Internal server error.' });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`Student Voice server running at http://localhost:${port}`);
  });
}
