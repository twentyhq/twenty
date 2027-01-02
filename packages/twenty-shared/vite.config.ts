import path from 'path';
import { defineConfig, type Rolldown } from 'vite';
import packageJson from './package.json';
import { createBundledSourcePlugin } from './vite.bundled-source-plugin';

const moduleEntries = Object.keys((packageJson as any).exports || {})
  .filter(
    (key) => key !== './style.css' && key !== '.' && !key.startsWith('./src/'),
  )
  .map((module) => `src/${module.replace(/^\.\//, '')}/index.ts`);

const entries = Object.fromEntries(
  ['src/index.ts', ...moduleEntries].map((entry) => [
    entry.replace(/^src\//, '').replace(/\.ts$/, ''),
    entry,
  ]),
);

// Tooling skips dist/node_modules. Rolldown drops the `?source` query from `name`, so those
// modules need their own suffix to not take the file name of the module they are built from.
const getOutputFileName =
  (extension: 'cjs' | 'mjs') =>
  ({ name, facadeModuleId }: Rolldown.PreRenderedChunk) =>
    `${name.replace(/^(?:.*\/)?node_modules\//, 'vendor/')}${
      facadeModuleId?.endsWith('?source') ? '.source' : ''
    }.${extension}`;

export default defineConfig(() => {
  return {
    root: __dirname,
    cacheDir: '../../node_modules/.vite/packages/twenty-shared',
    plugins: [createBundledSourcePlugin()],
    resolve: {
      tsconfigPaths: true,
      alias: {
        '@/': path.resolve(__dirname, 'src') + '/',
      },
    },
    build: {
      emptyOutDir: false,
      outDir: 'dist',
      lib: { entry: entries, name: 'twenty-shared' },
      rolldownOptions: {
        external: [
          ...Object.keys((packageJson as any).dependencies || {}),
          'typescript',
          'node:fs',
          'node:fs/promises',
          'node:module',
          'node:path',
          'node:zlib',
          // TODO: i18n now hashes with @noble/hashes, so this node:crypto external looks removable.
          'node:crypto',
        ],
        output: [
          {
            format: 'es',
            preserveModules: true,
            preserveModulesRoot: 'src',
            entryFileNames: getOutputFileName('mjs'),
          },
          {
            format: 'cjs',
            esModule: true,
            exports: 'named',
            preserveModules: true,
            preserveModulesRoot: 'src',
            entryFileNames: getOutputFileName('cjs'),
          },
          // Dev servers resolve this merged build through the `development` export
          // condition: ~40 files instead of ~1000, so they need no pre-bundling.
          {
            format: 'es',
            dir: 'dist/dev',
            entryFileNames: '[name].mjs',
            chunkFileNames: 'chunks/[name].mjs',
          },
        ],
      },
    },
    logLevel: 'warn',
  };
});
