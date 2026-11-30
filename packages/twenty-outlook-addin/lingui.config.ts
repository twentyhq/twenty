import { defineConfig } from '@lingui/conf';

export default defineConfig({
  sourceLocale: 'en',
  locales: ['en'],
  catalogs: [
    {
      path: '<rootDir>/src/locales/{locale}',
      include: ['<rootDir>/src'],
      exclude: ['**/__tests__/**', '**/locales/**'],
    },
  ],
  format: 'po',
  compileNamespace: 'ts',
});
