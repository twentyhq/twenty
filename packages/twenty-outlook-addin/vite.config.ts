import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const DEV_CERTS_DIRECTORY = join(homedir(), '.office-addin-dev-certs');

// Outlook only loads add-ins over trusted HTTPS; `yarn certs:install` creates the localhost certificate.
const getDevHttpsOptions = () => {
  const certificatePath = join(DEV_CERTS_DIRECTORY, 'localhost.crt');
  const keyPath = join(DEV_CERTS_DIRECTORY, 'localhost.key');

  if (!existsSync(certificatePath) || !existsSync(keyPath)) {
    throw new Error(
      'No localhost certificate found. Run `yarn certs:install` once, then `yarn dev` again.',
    );
  }

  return {
    cert: readFileSync(certificatePath),
    key: readFileSync(keyPath),
    ca: readFileSync(join(DEV_CERTS_DIRECTORY, 'ca.crt')),
  };
};

export default defineConfig(({ command, mode }) => ({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        taskpane: resolve(__dirname, 'index.html'),
        authStart: resolve(__dirname, 'auth-start.html'),
        authCallback: resolve(__dirname, 'auth-callback.html'),
      },
    },
  },
  server: {
    port: 3030,
    strictPort: true,
    // Vitest also runs as serve, and CI has no localhost certificate
    https:
      command === 'serve' && mode !== 'test' ? getDevHttpsOptions() : undefined,
  },
  test: {
    environment: 'jsdom',
    // Node's own localStorage global shadows jsdom's and is undefined without a backing file
    execArgv: ['--no-experimental-webstorage'],
    setupFiles: ['src/testing/setupTests.ts'],
  },
}));
