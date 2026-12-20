import { defineConfig } from 'vitest/config';

// Starts the real services against a throwaway database, then drives them through GraphQL.
export default defineConfig({
  test: {
    include: ['src/**/*.e2e.ts'],
    globalSetup: ['./src/global-setup.ts'],
    testTimeout: 20000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
