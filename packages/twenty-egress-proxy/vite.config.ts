import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

const NODE_BUILTIN_MODULES = new Set([
  ...builtinModules,
  ...builtinModules.map((moduleName) => `node:${moduleName}`),
]);

export default defineConfig({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/packages/twenty-egress-proxy',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'node24',
    lib: {
      entry: { main: 'src/main.ts' },
      formats: ['es'],
    },
    rollupOptions: {
      external: (id: string) => NODE_BUILTIN_MODULES.has(id),
      output: { entryFileNames: '[name].mjs' },
    },
  },
  logLevel: 'warn',
});
