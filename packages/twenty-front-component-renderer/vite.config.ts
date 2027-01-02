import path from 'path';
import { type PackageJson } from 'type-fest';
import { defineConfig } from 'vite';

import packageJson from './package.json';
import { createDomutilsStubPlugin } from './scripts/worker/createDomutilsStubPlugin';

export default defineConfig(() => {
  return {
    root: __dirname,
    cacheDir:
      '../../node_modules/.vite/packages/twenty-front-component-renderer',
    resolve: {
      tsconfigPaths: true,
      alias: {
        '@/': path.resolve(__dirname, 'src') + '/',
      },
    },
    worker: {
      format: 'iife',
      rolldownOptions: {
        output: {
          codeSplitting: false,
        },
      },
      plugins: () => [
        createDomutilsStubPlugin(),
        {
          name: 'define-process-env',
          transform: (code: string) =>
            code
              .replace(/process\.env\.NODE_ENV/g, JSON.stringify('production'))
              .replace(/process\.env/g, '{}'),
        },
      ],
    },
    build: {
      emptyOutDir: false,
      outDir: 'dist',
      lib: {
        entry: 'src/index.ts',
        name: 'twenty-front-component-renderer',
      },
      rolldownOptions: {
        onLog: (level, log, defaultHandler) => {
          if (
            log.code === 'MODULE_LEVEL_DIRECTIVE' &&
            log.message.includes('"use client"')
          ) {
            return;
          }
          defaultHandler(level, log);
        },
        external: (id: string) => {
          const deps = Object.keys(
            (packageJson as PackageJson).dependencies || {},
          );

          return deps.some((dep) => id === dep || id.startsWith(dep + '/'));
        },
        output: [
          {
            format: 'es',
            entryFileNames: '[name].mjs',
          },
          {
            format: 'cjs',
            esModule: true,
            exports: 'named',
            entryFileNames: '[name].cjs',
          },
        ],
      },
    },
    logLevel: 'warn',
  };
});
