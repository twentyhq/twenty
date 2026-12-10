import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

const NODE_BUILTIN_MODULES = new Set([
  ...builtinModules,
  ...builtinModules.map((moduleName) => `node:${moduleName}`),
]);

// twenty-shared's utils barrel reaches react-router, whose react peers the image doesn't install; tree-shaking drops them anyway.
const REACT_MODULE_PATTERN = /^react(-dom)?(\/|$)/;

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
      external: (id: string) =>
        NODE_BUILTIN_MODULES.has(id) || REACT_MODULE_PATTERN.test(id),
      output: { entryFileNames: '[name].mjs' },
    },
  },
  logLevel: 'warn',
});
