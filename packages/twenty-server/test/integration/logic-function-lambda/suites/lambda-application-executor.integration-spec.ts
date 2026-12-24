import { randomUUID } from 'crypto';

import { ResourceNotFoundException } from '@aws-sdk/client-lambda';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import {
  computeBundleChecksum,
  installPackagedApplication,
  type PackagedLogicFunction,
} from 'test/integration/logic-function-lambda/utils/install-packaged-application.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';
import { getLambdaBundlePathOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-bundle-path-or-throw.util';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const LAMBDA_TEST_TIMEOUT_MS = 300_000;

const buildBundle = (name: string) =>
  `export const main = async () => ({ ranBundle: '${name}' });`;

describe('One Lambda per packaged application (integration)', () => {
  const applicationUniversalIdentifier = randomUUID();
  const roleId = randomUUID();
  const firstFunctionId = randomUUID();
  const secondFunctionId = randomUUID();
  const applicationLambdaName = getApplicationLambdaExecutorName({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    applicationUniversalIdentifier,
  });

  let flociLambdaDriver: FlociLambdaDriver;

  const installVersion = async (
    version: string,
    logicFunctions: PackagedLogicFunction[],
  ) => {
    await installPackagedApplication({
      lambdaClient: flociLambdaDriver.lambdaClient,
      resourceNamespace: flociLambdaDriver.resourceNamespace,
      applicationUniversalIdentifier,
      roleId,
      version,
      logicFunctions,
    });
    await waitForAllJobsToFinish();
  };

  const getLambda = (functionName: string) =>
    flociLambdaDriver.lambdaClient.getFunction({ FunctionName: functionName });

  const getApplicationLambdaState = async () => {
    const { Tags, Configuration } = await getLambda(applicationLambdaName);

    return {
      bundleChecksum: Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG],
      codeSha256: Configuration?.CodeSha256,
      lastModified: Configuration?.LastModified,
    };
  };

  const invokeBundle = async (bundle: string) => {
    const { Payload } = await flociLambdaDriver.lambdaClient.invoke({
      FunctionName: applicationLambdaName,
      Payload: JSON.stringify({
        params: {},
        env: {},
        handlerName: 'main',
        bundlePath: getLambdaBundlePathOrThrow(computeBundleChecksum(bundle)),
      }),
    });

    return JSON.parse(Payload?.transformToString() ?? 'null');
  };

  beforeAll(async () => {
    flociLambdaDriver = await switchToFlociLambdaDriver();
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_LAMBDA_ENABLED,
      value: true,
      expectToFail: false,
    });
  }, LAMBDA_TEST_TIMEOUT_MS);

  afterAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_LAMBDA_ENABLED,
      value: false,
      expectToFail: false,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
    await waitForAllJobsToFinish();
    await flociLambdaDriver?.restore();
  }, LAMBDA_TEST_TIMEOUT_MS);

  it(
    'follows the application from its install to its uninstall',
    async () => {
      await installVersion('1.0.0', [
        { universalIdentifier: firstFunctionId, bundle: buildBundle('first') },
        {
          universalIdentifier: secondFunctionId,
          bundle: buildBundle('second'),
        },
      ]);

      const installed = await getApplicationLambdaState();

      expect(await invokeBundle(buildBundle('first'))).toEqual({
        ranBundle: 'first',
      });
      expect(await invokeBundle(buildBundle('second'))).toEqual({
        ranBundle: 'second',
      });

      const logicFunctions = await getCoreRepository<LogicFunctionEntity>(
        LogicFunctionEntity,
      ).findBy([
        { universalIdentifier: firstFunctionId },
        { universalIdentifier: secondFunctionId },
      ]);

      expect(logicFunctions).toHaveLength(2);

      for (const { id } of logicFunctions) {
        await expect(getLambda(id)).rejects.toThrow(ResourceNotFoundException);
      }

      await installVersion('1.1.0', [
        {
          universalIdentifier: firstFunctionId,
          bundle: buildBundle('first upgraded'),
        },
        {
          universalIdentifier: secondFunctionId,
          bundle: buildBundle('second'),
        },
      ]);

      const upgraded = await getApplicationLambdaState();

      expect(upgraded.bundleChecksum).not.toBe(installed.bundleChecksum);
      expect(await invokeBundle(buildBundle('first upgraded'))).toEqual({
        ranBundle: 'first upgraded',
      });
      expect(await invokeBundle(buildBundle('first'))).toMatchObject({
        errorType: 'LogicFunctionBundleNotInstalledError',
      });

      await installVersion('1.2.0', [
        {
          universalIdentifier: secondFunctionId,
          bundle: buildBundle('second'),
        },
      ]);

      expect((await getApplicationLambdaState()).bundleChecksum).not.toBe(
        upgraded.bundleChecksum,
      );
      expect(await invokeBundle(buildBundle('second'))).toEqual({
        ranBundle: 'second',
      });

      await uninstallApplication({
        universalIdentifier: applicationUniversalIdentifier,
        expectToFail: false,
      });
      await waitForAllJobsToFinish();

      await expect(getLambda(applicationLambdaName)).rejects.toThrow(
        ResourceNotFoundException,
      );
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );
});
