import express from 'express';
import { existsSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const upstream = new URL(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '');
if (upstream.protocol !== 'https:' || !upstream.hostname.endsWith('.supabase.co')) {
  throw new Error('SUPABASE_URL debe apuntar al proyecto Supabase por HTTPS.');
}
const index = fileURLToPath(new URL('../frontend/dist/index.html', import.meta.url));
if (!existsSync(index)) throw new Error('Ejecuta npm run build:server primero.');

const app = express();
app.disable('x-powered-by');
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const methods = new Set(['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE']);
const requestHeaders = [
  'apikey',
  'authorization',
  'accept',
  'content-type',
  'prefer',
  'range',
  'range-unit',
  'accept-profile',
  'content-profile',
  'x-client-info',
  'x-supabase-api-version',
];
const responseHeaders = [
  'content-type',
  'content-range',
  'range-unit',
  'preference-applied',
  'retry-after',
];

app.use(
  ['/auth/v1', '/rest/v1'],
  express.raw({ type: () => true, limit: '1mb' }),
  async (req, res) => {
    if (!methods.has(req.method)) return res.sendStatus(405);
    res.set('Cache-Control', 'no-store');
    const destination = new URL(req.originalUrl, upstream.origin);
    if (
      destination.origin !== upstream.origin ||
      !/^\/(auth|rest)\/v1(?:\/|$)/.test(destination.pathname) ||
      /%|\\/.test(destination.pathname)
    ) {
      return res.sendStatus(400);
    }

    const headers = new Headers();
    for (const name of requestHeaders) {
      const value = req.get(name);
      if (value) headers.set(name, value);
    }
    try {
      const response = await fetch(destination, {
        method: req.method,
        headers,
        body:
          Buffer.isBuffer(req.body) && req.body.length > 0 && !['GET', 'HEAD'].includes(req.method)
            ? req.body
            : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });
      if (response.status >= 300 && response.status < 400 && response.status !== 304) {
        await response.body?.cancel();
        return res.status(502).json({ message: 'Redirección inesperada de Supabase.' });
      }
      res.status(response.status);
      for (const name of responseHeaders) {
        const value = response.headers.get(name);
        if (value) res.set(name, value);
      }
      if (!response.body || req.method === 'HEAD') return res.end();
      await pipeline(Readable.fromWeb(response.body), res);
    } catch {
      if (!res.headersSent && !res.destroyed) {
        res.status(502).json({ message: 'Supabase no está disponible.' });
      }
    }
  },
);

app.get('/', (_req, res) => res.sendFile(index, { maxAge: 0 }));
app.use(express.static(fileURLToPath(new URL('../frontend/dist/', import.meta.url))));
const port = Number(process.env.PORT || 4180);
const host = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
const server = app.listen(port, host, () => console.log(`SGEU escuchando en ${host}:${port}`));
process.on('SIGTERM', () => server.close());
