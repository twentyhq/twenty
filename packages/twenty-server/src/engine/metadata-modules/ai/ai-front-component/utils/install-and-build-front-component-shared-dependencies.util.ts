import { mkdtemp, rm, writeFile } from 'fs/promises';
import { z } from 'zod';
import { parseFrontComponentSharedDependencies } from 'twenty-shared/front-component-build';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { tmpdir } from 'os';
import { join } from 'path';
import { installYarnDependencies } from 'src/engine/core-modules/application/application-package/constants/yarn-engine/install-yarn-dependencies.cjs';

import { FrontComponentBuildException } from 'src/engine/metadata-modules/ai/ai-front-component/exceptions/front-component-build.exception';
import { buildFrontComponentSharedDependencies } from 'src/engine/metadata-modules/ai/ai-front-component/utils/build-front-component-shared-dependencies.util';
import { getAiFrontComponentSharedDependencies } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-ai-front-component-shared-dependencies.util';

const INSTALL_TIMEOUT_MS = 240_000;

const INSTALL_PACKAGE_JSON_FIELD_NAMES = [
  'name',
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
  'dependenciesMeta',
  'peerDependenciesMeta',
  'resolutions',
];

export const installAndBuildFrontComponentSharedDependencies = async ({
  packageJson,
  yarnLock,
  yarnEngineDirectory,
}: {
  packageJson: string;
  yarnLock: string;
  yarnEngineDirectory: string;
}) => {
  const rawPackageJsonContent = z
    .record(z.string(), z.unknown())
    .parse(JSON.parse(packageJson));
  const packageJsonContent = z
    .object({
      frontComponentSharedDependencies: z.unknown().optional(),
      dependencies: z.record(z.string(), z.string()).optional(),
      devDependencies: z.record(z.string(), z.string()).optional(),
    })
    .parse(rawPackageJsonContent);
  const { dependencies, errors } = parseFrontComponentSharedDependencies(
    packageJsonContent.frontComponentSharedDependencies,
  );

  if (isNonEmptyArray(errors)) {
    throw new FrontComponentBuildException({
      message: errors.join('\n'),
      code: 'INVALID_INPUT',
    });
  }

  const directory = await mkdtemp(join(tmpdir(), 'front-component-vendor-'));

  try {
    await Promise.all([
      writeFile(
        join(directory, 'package.json'),
        JSON.stringify(
          Object.fromEntries(
            Object.entries(rawPackageJsonContent).filter(([fieldName]) =>
              INSTALL_PACKAGE_JSON_FIELD_NAMES.includes(fieldName),
            ),
          ),
        ),
      ),
      writeFile(join(directory, 'yarn.lock'), yarnLock),
    ]);
    await installYarnDependencies({
      directory,
      yarnEngineDirectory,
      args: ['install', '--immutable', '--mode=skip-build'],
      env: {
        YARN_ENABLE_SCRIPTS: 'false',
        YARN_ENABLE_GLOBAL_CACHE: 'false',
        YARN_GLOBAL_FOLDER: join(directory, '.yarn/global'),
      },
      timeout: INSTALL_TIMEOUT_MS,
    });

    return await buildFrontComponentSharedDependencies({
      resolveDirectory: directory,
      dependencies: getAiFrontComponentSharedDependencies({
        declaredDependencies: dependencies ?? [],
        installedPackageNames: Object.keys({
          ...packageJsonContent.dependencies,
          ...packageJsonContent.devDependencies,
        }),
      }),
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
};
