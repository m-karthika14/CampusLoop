import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/tests/**/*.test.js'],
    // The first run downloads a MongoDB binary.
    hookTimeout: 300_000,
    testTimeout: 30_000,
    fileParallelism: false,
  },
});
