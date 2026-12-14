import { createRequire } from 'node:module';
import path from 'node:path';

import type * as esbuild from 'esbuild';

import { getWatchInputPlugins } from '@/app/dev/collect-watch-inputs';
import { pathExists } from '@/app/fs-utils';
import { conditionalAvailabilityTransformPlugin } from '@/app/source/conditional-availability-transform-plugin';

const MANIFEST_MOCK_MODULES = [
  'twenty-client-sdk/core',
  'twenty-client-sdk/metadata',
];

// Its own prototype, since esbuild resolves named imports through a copy inheriting from it
const MANIFEST_MOCK_MODULE_SOURCE = `
const mock = new Proxy(function () {}, {
  get: (_target, key) => (key === Symbol.toPrimitive ? () => '' : mock),
  apply: () => mock,
  construct: () => mock,
  getPrototypeOf: () => mock,
});
module.exports = mock;
`;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const manifestMockPlugin: esbuild.Plugin = {
  name: 'manifest-mock',
  setup: (build) => {
    const escapedModules = MANIFEST_MOCK_MODULES.map(escapeRegExp);
    const filter = new RegExp(`^(${escapedModules.join('|')})(/.*)?$`);

    build.onResolve({ filter }, ({ path: modulePath }) => ({
      path: modulePath,
      namespace: 'manifest-mock',
    }));

    build.onLoad({ filter: /.*/, namespace: 'manifest-mock' }, () => ({
      contents: MANIFEST_MOCK_MODULE_SOURCE,
      loader: 'js',
    }));
  },
};

export const getManifestModuleBuildOptions = async (
  appPath: string,
): Promise<esbuild.BuildOptions> => {
  const tsconfigPath = path.join(appPath, 'tsconfig.json');
  const hasTsconfig = await pathExists(tsconfigPath);

  const appRequire = createRequire(path.join(appPath, 'package.json'));
  let reactPath: string | undefined;
  let reactDomPath: string | undefined;

  try {
    reactPath = path.dirname(appRequire.resolve('react/package.json'));
    reactDomPath = path.dirname(appRequire.resolve('react-dom/package.json'));
  } catch {}

  return {
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node18',
    jsx: 'automatic',
    tsconfig: hasTsconfig ? tsconfigPath : undefined,
    loader: { '.css': 'empty' },
    // Loaded once from the app at evaluation instead of copied into every definition
    external: ['twenty-sdk', 'twenty-sdk/*'],
    alias: {
      ...(reactPath && { react: reactPath }),
      ...(reactDomPath && { 'react-dom': reactDomPath }),
    },
    plugins: [
      ...getWatchInputPlugins(),
      conditionalAvailabilityTransformPlugin,
      manifestMockPlugin,
    ],
    logLevel: 'silent',
  };
};
