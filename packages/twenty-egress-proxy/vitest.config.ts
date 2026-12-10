import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'twenty-egress-proxy',
    environment: 'node',
    include: ['src/**/*.spec.ts', 'src/**/*.integration-spec.ts'],
  },
});
