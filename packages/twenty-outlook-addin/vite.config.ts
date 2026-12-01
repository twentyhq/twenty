import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const DEV_CERTS_DIRECTORY = join(homedir(), '.office-addin-dev-certs');

// Outlook only loads add-ins over trusted HTTPS; `yarn certs:install` creates the localhost certificate.
const getDevHttpsOptions = () => {
  const certificatePath = join(DEV_CERTS_DIRECTORY, 'localhost.crt');
  const keyPath = join(DEV_CERTS_DIRECTORY, 'localhost.key');

  if (!existsSync(certificatePath) || !existsSync(keyPath)) {
    return undefined;
  }

  return {
    cert: readFileSync(certificatePath),
    key: readFileSync(keyPath),
    ca: readFileSync(join(DEV_CERTS_DIRECTORY, 'ca.crt')),
  };
};

// Checked when the dev server starts, not when tools such as knip or Vitest load this config
const requireDevHttps = (): Plugin => ({
  name: 'require-dev-https',
  apply: (_config, { command, mode }) => command === 'serve' && mode !== 'test',
  configureServer: (server) => {
    if (server.config.server.https === undefined) {
      throw new Error(
        'No localhost certificate found. Run `yarn certs:install` once, then `yarn dev` again.',
      );
    }
  },
});

export default defineConfig(({ command, mode }) => ({
  plugins: [requireDevHttps()],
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
