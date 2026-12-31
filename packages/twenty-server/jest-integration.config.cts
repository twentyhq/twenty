import type { JestConfigWithTsJest } from 'ts-jest';

const {
  isNonEmptyString,
}: typeof import('@sniptt/guards') = require('@sniptt/guards');
const dotenv: typeof import('dotenv') = require('dotenv');
const {
  pathsToModuleNameMapper,
}: typeof import('ts-jest') = require('ts-jest');

const {
  SSO_TEST_ENVIRONMENT_VARIABLE_NAMES,
}: typeof import('./test/integration/sso/constants/sso-test-environment-variable-names.constant') = require('./test/integration/sso/constants/sso-test-environment-variable-names.constant.ts');
const testTokens: typeof import('./test/integration/constants/test-tokens.json') = require('./test/integration/constants/test-tokens.json');
const tsConfig = require('./tsconfig.json');

if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: '.env.test', override: true });
} else {
  dotenv.config({ path: '.env', override: true });
}

const isBillingEnabled = process.env.IS_BILLING_ENABLED === 'true';
const isClickhouseEnabled = process.env.CLICKHOUSE_URL !== undefined;
const isSsoTestIdentityProviderConfigured = Object.values(
  SSO_TEST_ENVIRONMENT_VARIABLE_NAMES,
).every((name) => isNonEmptyString(process.env[name]));
// Always in CI so a missing secret fails loudly, except fork PRs which get no secrets
const isSsoSuiteEnabled =
  (process.env.CI === 'true' && process.env.IS_FORK_PULL_REQUEST !== 'true') ||
  isSsoTestIdentityProviderConfigured;

const jestConfig: JestConfigWithTsJest = {
  // Write inline snapshots without Prettier; oxfmt is this repo's formatter.
  prettierPath: null,
  silent: false,
  errorOnDeprecated: true,
  maxConcurrency: 1,
  moduleFileExtensions: ['js', 'mjs', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  cacheDirectory:
    '<rootDir>/../../.cache/jest/packages/twenty-server-integration',
  testPathIgnorePatterns: [
    ...(isBillingEnabled ? [] : ['<rootDir>/test/integration/billing']),
    ...(isClickhouseEnabled ? [] : ['<rootDir>/test/integration/audit']),
    ...(isSsoSuiteEnabled ? [] : ['<rootDir>/test/integration/sso']),
    // Needs a secure-deployment app; runs via jest-integration-secure.config.cts (nx test:integration:secure)
    '<rootDir>/test/integration/secure-deployment',
  ],
  testRegex: '\\.integration-spec\\.ts$',
  testSequencer: '<rootDir>/jest-integration-sequencer.cts',
  modulePathIgnorePatterns: ['<rootDir>/dist'],
  globalSetup: '<rootDir>/test/integration/utils/setup-test.ts',
  globalTeardown: '<rootDir>/test/integration/utils/teardown-test.ts',
  setupFilesAfterEnv: [
    '<rootDir>/test/integration/utils/setup-wait-for-all-jobs-between-tests.ts',
  ],
  testTimeout: 90000,
  maxWorkers: 1,
  // ESM-only deps (jsdom 29 and msw chains, ai, @ai-sdk/*, @workflow/serde) that swc must transform for jest
  transformIgnorePatterns: [
    '/node_modules/(?!(.*/node_modules/)?(@nestjs|@graphql-yoga|file-type|@file-type|strtok3|token-types|@borewit|@tokenizer|uint8array-extras|jsdom|html-encoding-sniffer|whatwg-encoding|@exodus|parse5|entities|tough-cookie|@csstools|@asamuzakjp|msw|@mswjs|until-async|@bundled-es-modules|@open-draft|strict-event-emitter|headers-polyfill|outvariant|is-node-process|path-to-regexp|statuses|cookie|digest-fetch|md5|email-reply-parser|ai|@ai-sdk|@workflow|htmlparser2|marked|domhandler|domutils|dom-serializer|domelementtype|@faker-js|@modelcontextprotocol/ext-apps|archiver|zip-stream|compress-commons|crc32-stream|is-stream|zod)/)',
  ],
  transform: {
    '^.+\\.(t|j|mj)s$': [
      '@swc/jest',
      {
        jsc: {
          parser: {
            syntax: 'typescript',
            tsx: false,
            decorators: true,
          },
          transform: {
            decoratorMetadata: true,
          },
          baseUrl: '.',
          paths: {
            'src/*': ['./src/*'],
            'test/*': ['./test/*'],
          },
          experimental: {
            plugins: [
              [
                '@lingui/swc-plugin',
                {
                  stripNonEssentialFields: false,
                },
              ],
            ],
          },
        },
      },
    ],
  },
  moduleNameMapper: {
    ...pathsToModuleNameMapper(tsConfig.compilerOptions.paths, {
      prefix: '<rootDir>/',
    }),
    '^test/(.*)$': '<rootDir>/test/$1',
    '^file-type$': require.resolve('file-type'),
  },
  globals: {
    APP_PORT: 4000,
    NODE_ENV: 'test',
    ...testTokens,
  },
};

module.exports = jestConfig;
