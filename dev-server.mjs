// Zkušební server: node dev-server.mjs → http://localhost:4173
// Nahrazuje Supabase, dokud je config.js prázdný. Skóre drží jen v paměti. Heslo: test
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const rows = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, home: null, away: null }));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const json = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  let body = ''; for await (const c of req) body += c;
  if (url.pathname === '/auth/v1/token') {
    const b = JSON.parse(body);
    const ok = b.refresh_token === 'r' || b.password === 'test';
    return ok ? json(200, { access_token: 'a', refresh_token: 'r', expires_in: 3600 }) : json(400, {});
  }
  if (url.pathname === '/rest/v1/scores') {
    if (req.method === 'GET') return json(200, rows);
    if (req.headers.authorization !== 'Bearer a') return json(401, {});
    const row = rows.find((r) => `eq.${r.id}` === url.searchParams.get('id'));
    const { home, away } = JSON.parse(body);
    return json(200, [Object.assign(row, { home, away })]);
  }
  if (url.pathname === '/admin') { res.writeHead(301, { Location: '/admin/' }); return res.end(); } // jako GitHub Pages
  const path = normalize(decodeURIComponent(url.pathname)).replace(/\/$/, '/index.html');
  try {
    const file = await readFile(join(import.meta.dirname, path));
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'text/plain' }); res.end(file);
  } catch { res.writeHead(404); res.end(); }
}).listen(4173, '127.0.0.1');
