import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { ADMIN, E2E_DATABASE_URL, GATEWAY_URL, OTHER_ADMIN, serviceEnv } from './env.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dist = (app: string, file = 'main.js') => path.join(root, 'apps', app, 'dist', file);

async function resetDatabase() {
  const url = new URL(E2E_DATABASE_URL);
  const dbName = url.pathname.slice(1);
  // Create the database if needed, connecting to the default one first.
  const admin = new pg.Client({ connectionString: E2E_DATABASE_URL.replace(`/${dbName}`, '/postgres') });
  await admin.connect();
  const exists = await admin.query('select 1 from pg_database where datname = $1', [dbName]);
  if (exists.rowCount === 0) await admin.query(`create database "${dbName}"`);
  await admin.end();

  const client = new pg.Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  await client.query('drop schema if exists auth, books, loans, drizzle cascade');
  await client.end();
}

function seedAdmin(a: typeof ADMIN) {
  const result = spawnSync('node', [dist('auth', 'seed-admin.js'), a.group, a.email, a.name, a.password], {
    env: serviceEnv(),
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(`seed-admin failed: ${result.stderr}`);
}

async function waitForGateway() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(GATEWAY_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: '{ invite(token: "ping") { valid } }' }),
      });
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Gateway did not start within 30s');
}

export default async function setup() {
  await resetDatabase();
  seedAdmin(ADMIN);
  seedAdmin(OTHER_ADMIN);

  const children: ChildProcess[] = [];
  const logs: string[] = [];
  for (const app of ['auth', 'books', 'loans', 'gateway']) {
    const child = spawn('node', [dist(app)], { env: serviceEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout?.on('data', (d) => logs.push(`[${app}] ${d}`));
    child.stderr?.on('data', (d) => logs.push(`[${app}] ${d}`));
    children.push(child);
  }

  try {
    await waitForGateway();
  } catch (error) {
    console.error(logs.join(''));
    children.forEach((c) => c.kill());
    throw error;
  }

  return () => {
    children.forEach((c) => c.kill());
  };
}
