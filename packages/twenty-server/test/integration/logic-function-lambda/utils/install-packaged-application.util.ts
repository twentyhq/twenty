import { createHash } from 'crypto';

import { type Lambda } from '@aws-sdk/client-lambda';
import { publishNamedDependencyLayerFixture } from 'test/integration/logic-function-lambda/utils/publish-dependency-layer-fixture.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { computePackageJsonChecksum } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getLambdaDepsLayerName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-deps-layer-name.util';

export type PackagedLogicFunction = {
  universalIdentifier: string;
  bundle: string;
  handlerName?: string;
};

export const computeBundleChecksum = (bundle: string): string =>
  createHash('md5').update(bundle).digest('hex');

export const installPackagedApplication = async ({
  lambdaClient,
  resourceNamespace,
  applicationUniversalIdentifier,
  roleId,
  version,
  logicFunctions,
  preInstallFunctionId,
}: {
  lambdaClient: Lambda;
  resourceNamespace: string;
  applicationUniversalIdentifier: string;
  roleId: string;
  version: string;
  logicFunctions: PackagedLogicFunction[];
  preInstallFunctionId?: string;
}): Promise<void> => {
  const packageJson = JSON.stringify({
    name: `test-packaged-${applicationUniversalIdentifier}`,
    version,
  });

  // Building the real layer would run yarn install against the npm registry.
  await publishNamedDependencyLayerFixture({
    lambdaClient,
    layerName: getLambdaDepsLayerName({
      flatApplication: {
        universalIdentifier: applicationUniversalIdentifier,
        yarnLockChecksum: null,
        packageJsonChecksum: computePackageJsonChecksum(packageJson),
      },
      namespace: resourceNamespace,
    }),
  });

  const manifest = buildBaseManifest({
    appId: applicationUniversalIdentifier,
    roleId,
    overrides: {
      logicFunctions: logicFunctions.map(
        ({ universalIdentifier, bundle, handlerName = 'main' }) => ({
          universalIdentifier,
          name: universalIdentifier,
          handlerName,
          sourceHandlerPath: `src/${universalIdentifier}.ts`,
          builtHandlerPath: `src/${universalIdentifier}.mjs`,
          builtHandlerChecksum: computeBundleChecksum(bundle),
        }),
      ),
    },
  });

  const tarballBuffer = await createAppTarball({
    'manifest.json': JSON.stringify({
      ...manifest,
      application: {
        ...manifest.application,
        ...(isDefined(preInstallFunctionId) && {
          preInstallLogicFunction: {
            universalIdentifier: preInstallFunctionId,
            shouldRunOnVersionUpgrade: true,
          },
        }),
      },
    }),
    'package.json': packageJson,
    ...Object.fromEntries(
      logicFunctions.flatMap(({ universalIdentifier, bundle }) => [
        [`src/${universalIdentifier}.ts`, bundle],
        [`src/${universalIdentifier}.mjs`, bundle],
      ]),
    ),
  });

  await uploadAppTarball({
    tarballBuffer,
    universalIdentifier: applicationUniversalIdentifier,
    expectToFail: false,
  });
  await installApplication({
    input: { universalIdentifier: applicationUniversalIdentifier },
    expectToFail: false,
  });
};
