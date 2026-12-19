import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC compiles the tests so Nest's decorator metadata is emitted, like tsc does for the build.
export default defineConfig({
  plugins: [swc.vite()],
  test: { include: ['src/**/*.spec.ts'] },
});
