const jestConfig = {
  silent: true,
  displayName: 'twenty-shared',
  preset: '../../jest.preset.js',
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/jest.setup.ts'],
  transformIgnorePatterns: ['../../node_modules/(?!(@lingui|@messageformat)/)'],
  transform: {
    '^.+\\.(mjs|[tj]sx?)$': [
      '@swc/jest',
      {
        jsc: {
          parser: {
            syntax: 'typescript',
            tsx: true,
            decorators: true,
          },
          transform: {
            react: { runtime: 'automatic' },
            decoratorMetadata: true,
          },
        },
      },
    ],
  },
  moduleNameMapper: {
    // TODO prastoin investigate not working with pathsToModuleNameMapper
    '/^@/(.*)$/': './src/$1',
    '\\.(jpg|jpeg|png|gif|webp|svg|svg\\?react)$':
      '<rootDir>/__mocks__/imageMockShared.js',
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'mjs'],
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  coverageDirectory: './coverage',
  coverageThreshold: {
    global: {
      statements: 80,
      lines: 90,
      functions: 75,
    },
  },
};

export default jestConfig;
