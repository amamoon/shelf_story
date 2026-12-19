import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import * as schema from './schema.js';

export type LoansDatabase = NodePgDatabase<typeof schema>;

export const DATABASE = Symbol('DATABASE');

const migrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../drizzle',
);

export function createDatabase(url: string): { db: LoansDatabase; pool: pg.Pool } {
  const pool = new pg.Pool({ connectionString: url });
  return { db: drizzle(pool, { schema }), pool };
}

/** Applies any SQL files in apps/loans/drizzle that have not run yet. */
export async function runMigrations(db: LoansDatabase): Promise<void> {
  await migrate(db, {
    migrationsFolder,
    // Kept outside the `loans` schema because the first migration creates that schema.
    migrationsSchema: 'drizzle',
    migrationsTable: 'loans_migrations',
  });
}
