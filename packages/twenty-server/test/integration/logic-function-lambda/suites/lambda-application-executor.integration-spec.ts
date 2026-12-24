import { randomUUID } from 'crypto';

import { ResourceNotFoundException } from '@aws-sdk/client-lambda';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { clearCachedLambdaFunctions } from 'test/integration/logic-function-lambda/utils/clear-cached-lambda-functions.util';
import {
  computeBundleChecksum,
  installPackagedApplication,
  type PackagedLogicFunction,
} from 'test/integration/logic-function-lambda/utils/install-packaged-application.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type LambdaDriver } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda.driver';
import { type LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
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

  const getDriver = () =>
    getAppProviderByClassName<LogicFunctionDriverFactory>(
      'LogicFunctionDriverFactory',
    ).getCurrentDriver() as LambdaDriver;

  const warmUpApplication = async (applicationId: string) =>
    getAppProviderByClassName<LogicFunctionExecutorService>(
      'LogicFunctionExecutorService',
    ).warmUpApplication({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

  const installWithoutLambda = async (version: string) => {
    await installVersion(version, [
      { universalIdentifier: firstFunctionId, bundle: buildBundle('first') },
    ]);
    await flociLambdaDriver.lambdaClient.deleteFunction({
      FunctionName: applicationLambdaName,
    });
    await clearCachedLambdaFunctions();

    const { applicationId } = await getCoreRepository<LogicFunctionEntity>(
      LogicFunctionEntity,
    ).findOneByOrFail({ universalIdentifier: firstFunctionId });

    return applicationId;
  };

  const uninstallWithoutDeletingLambda = async () => {
    jest
      .spyOn(getDriver()['executorManager'], 'deleteOnceBuilt')
      .mockRejectedValueOnce(new Error('Lock wait budget exhausted'));

    await uninstallApplication({
      universalIdentifier: applicationUniversalIdentifier,
      expectToFail: false,
    });
  };

  const invalidateWorkspaceCache = () =>
    getAppProviderByClassName<CoreEntityCacheService>(
      'CoreEntityCacheService',
    ).invalidate('workspaceEntity', SEED_APPLE_WORKSPACE_ID);

  const expectNoApplicationLambda = () =>
    expect(getLambda(applicationLambdaName)).rejects.toThrow(
      ResourceNotFoundException,
    );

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

  it(
    'creates no Lambda with the flag off or for a deleted workspace',
    async () => {
      const applicationId = await installWithoutLambda('2.0.0');

      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_APPLICATION_LAMBDA_ENABLED,
        value: false,
        expectToFail: false,
      });
      await warmUpApplication(applicationId);
      await expectNoApplicationLambda();
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_APPLICATION_LAMBDA_ENABLED,
        value: true,
        expectToFail: false,
      });

      const workspaceRepository =
        getCoreRepository<WorkspaceEntity>(WorkspaceEntity);

      await workspaceRepository.softDelete({ id: SEED_APPLE_WORKSPACE_ID });
      await invalidateWorkspaceCache();

      try {
        await warmUpApplication(applicationId);
      } finally {
        await workspaceRepository.restore({ id: SEED_APPLE_WORKSPACE_ID });
        await invalidateWorkspaceCache();
      }

      await expectNoApplicationLambda();

      await warmUpApplication(applicationId);
      expect(await invokeBundle(buildBundle('first'))).toEqual({
        ranBundle: 'first',
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'leaves no Lambda when the application is uninstalled before or during its build',
    async () => {
      const executorManager = getDriver()['executorManager'];
      const awsClient = getDriver()['awsClient'];
      const ensureExecutorUpToDate =
        executorManager.ensureExecutorUpToDate.bind(executorManager);
      const waitFunctionActive = awsClient.waitFunctionActive.bind(awsClient);

      const firstApplicationId = await installWithoutLambda('3.0.0');

      jest
        .spyOn(executorManager, 'ensureExecutorUpToDate')
        .mockImplementationOnce(async (params) => {
          await uninstallWithoutDeletingLambda();

          return ensureExecutorUpToDate(params);
        });
      await warmUpApplication(firstApplicationId);
      await expectNoApplicationLambda();

      const secondApplicationId = await installWithoutLambda('3.1.0');
      const createdFunctionNames: string[] = [];

      jest
        .spyOn(awsClient, 'waitFunctionActive')
        .mockImplementationOnce(async (functionName, maxWaitTime) => {
          await waitFunctionActive(functionName, maxWaitTime);
          createdFunctionNames.push(functionName);
          await uninstallWithoutDeletingLambda();
        });
      await warmUpApplication(secondApplicationId);

      expect(createdFunctionNames).toEqual([applicationLambdaName]);
      await expectNoApplicationLambda();
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );
});
