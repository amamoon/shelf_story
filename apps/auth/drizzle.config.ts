import { defineConfig } from 'drizzle-kit';

// `nx run auth:db-generate` turns changes in schema.ts into a new SQL file in ./drizzle.
// The service applies pending files on startup.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  schemaFilter: ['auth'],
});
