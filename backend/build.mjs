import { spawnSync } from 'node:child_process';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const root = fileURLToPath(new URL('../', import.meta.url));
const localEnv = new URL('../frontend/.env.local', import.meta.url);
if (existsSync(localEnv)) loadEnvFile(fileURLToPath(localEnv));

const publicOrigin =
  process.env.SGEU_PUBLIC_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  `http://127.0.0.1:${process.env.PORT || 4180}`;
const url = new URL(publicOrigin);
if (!['http:', 'https:'].includes(url.protocol) || !process.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error('Configura una URL pública y la clave publicable de Supabase.');
}

const build = spawnSync(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'build', '--config', 'frontend/vite.config.js'],
  {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, VITE_SUPABASE_URL: url.origin },
  },
);
if (build.error) throw build.error;
process.exitCode = build.status ?? 1;
