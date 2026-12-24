import { randomUUID } from 'crypto';

import { ResourceNotFoundException } from '@aws-sdk/client-lambda';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { clearCachedLambdaFunctions } from 'test/integration/logic-function-lambda/utils/clear-cached-lambda-functions.util';
import { installExecutorWithoutBundle } from 'test/integration/logic-function-lambda/utils/install-executor-without-bundle.util';
import {
  computeBundleChecksum,
  installPackagedApplication,
  type PackagedLogicFunction,
} from 'test/integration/logic-function-lambda/utils/install-packaged-application.util';
import { installStubExecutor } from 'test/integration/logic-function-lambda/utils/install-stub-executor.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { DeleteReplacedLogicFunctionLambdasCommand } from 'src/engine/core-modules/logic-function/logic-function-lambda-migration/commands/delete-replaced-logic-function-lambdas.command';
import { RestoreLogicFunctionLambdasCommand } from 'src/engine/core-modules/logic-function/logic-function-lambda-migration/commands/restore-logic-function-lambdas.command';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';
import { getLambdaBundlePathOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-bundle-path-or-throw.util';
import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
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
    preInstallFunctionId?: string,
  ) => {
    await installPackagedApplication({
      lambdaClient: flociLambdaDriver.lambdaClient,
      resourceNamespace: flociLambdaDriver.resourceNamespace,
      applicationUniversalIdentifier,
      roleId,
      version,
      logicFunctions,
      preInstallFunctionId,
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

  const getLogicFunction = (universalIdentifier: string) =>
    getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity).findOneByOrFail(
      { universalIdentifier },
    );

  const runFunction = async (universalIdentifier: string) =>
    getAppProviderByClassName<LogicFunctionExecutorService>(
      'LogicFunctionExecutorService',
    ).execute({
      logicFunctionId: (await getLogicFunction(universalIdentifier)).id,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      payload: {},
    });

  const setApplicationLambdaEnabled = (value: boolean) =>
    updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_LAMBDA_ENABLED,
      value,
      expectToFail: false,
    });

  const deleteApplicationLambda = async () => {
    await flociLambdaDriver.lambdaClient.deleteFunction({
      FunctionName: applicationLambdaName,
    });
    await clearCachedLambdaFunctions();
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
    await setApplicationLambdaEnabled(true);
  }, LAMBDA_TEST_TIMEOUT_MS);

  afterAll(async () => {
    await setApplicationLambdaEnabled(false);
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

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { ranBundle: 'first' },
      });
      expect(await runFunction(secondFunctionId)).toMatchObject({
        data: { ranBundle: 'second' },
      });

      for (const { id } of [
        await getLogicFunction(firstFunctionId),
        await getLogicFunction(secondFunctionId),
      ]) {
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
    'runs a function whose bundle is not installed yet once the Lambda is updated',
    async () => {
      await installVersion('2.0.0', [
        { universalIdentifier: firstFunctionId, bundle: buildBundle('first') },
      ]);

      const installed = await getApplicationLambdaState();
      const { lambdaClient } = flociLambdaDriver;
      const { Configuration } = await getLambda(applicationLambdaName);

      await installVersion('2.1.0', [
        {
          universalIdentifier: firstFunctionId,
          bundle: buildBundle('first upgraded'),
        },
      ]);

      const upgraded = await getApplicationLambdaState();

      // Puts back an executor without the new bundle, as before the update of an upgrade.
      await installExecutorWithoutBundle({
        lambdaClient,
        functionName: applicationLambdaName,
      });
      await lambdaClient.tagResource({
        Resource: Configuration?.FunctionArn,
        Tags: {
          [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]: installed.bundleChecksum ?? '',
        },
      });
      await clearCachedLambdaFunctions();

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { ranBundle: 'first upgraded' },
      });
      expect((await getApplicationLambdaState()).bundleChecksum).toBe(
        upgraded.bundleChecksum,
      );
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'keeps running on the Lambda of the function until the shared one is ready, and back when the flag is off',
    async () => {
      await setApplicationLambdaEnabled(false);
      await deleteApplicationLambda();

      const { id } = await getLogicFunction(firstFunctionId);

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { ranBundle: 'first upgraded' },
      });

      await expect(getLambda(applicationLambdaName)).rejects.toThrow(
        ResourceNotFoundException,
      );

      await setApplicationLambdaEnabled(true);

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { ranBundle: 'first upgraded' },
      });

      await waitForAllJobsToFinish();
      // Shows which Lambda runs next: only the dedicated one answers this.
      await installStubExecutor({
        lambdaClient: flociLambdaDriver.lambdaClient,
        functionName: id,
        result: { executor: 'dedicated' },
      });

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { ranBundle: 'first upgraded' },
      });

      await setApplicationLambdaEnabled(false);

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { executor: 'dedicated' },
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'creates the shared Lambda during a run when the function has none of its own',
    async () => {
      const { id } = await getLogicFunction(firstFunctionId);

      await setApplicationLambdaEnabled(true);
      await deleteApplicationLambda();
      await flociLambdaDriver.lambdaClient.deleteFunction({ FunctionName: id });
      await clearCachedLambdaFunctions();

      expect(await runFunction(firstFunctionId)).toMatchObject({
        data: { ranBundle: 'first upgraded' },
      });
      await expect(getLambda(id)).rejects.toThrow(ResourceNotFoundException);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'runs the pre-install hook of an upgrade before the shared Lambda can be updated',
    async () => {
      await installVersion(
        '3.0.0',
        [
          { universalIdentifier: firstFunctionId, bundle: buildBundle('hook') },
          {
            universalIdentifier: secondFunctionId,
            bundle: buildBundle('second'),
          },
        ],
        firstFunctionId,
      );
      await installVersion(
        '3.1.0',
        [
          {
            universalIdentifier: firstFunctionId,
            bundle: buildBundle('hook upgraded'),
          },
          {
            universalIdentifier: secondFunctionId,
            bundle: buildBundle('second upgraded'),
          },
        ],
        firstFunctionId,
      );

      const { id } = await getLogicFunction(firstFunctionId);

      expect(await runFunction(secondFunctionId)).toMatchObject({
        data: { ranBundle: 'second upgraded' },
      });
      expect(
        (await getLambda(id)).Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG],
      ).toBe(computeBundleChecksum(buildBundle('hook upgraded')));
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'deletes the Lambdas the shared one replaced, and recreates them for a rollback',
    async () => {
      const { id: firstId } = await getLogicFunction(firstFunctionId);
      const { id: secondId } = await getLogicFunction(secondFunctionId);
      const driver = getAppProviderByClassName<LogicFunctionDriverFactory>(
        'LogicFunctionDriverFactory',
      ).getCurrentDriver();
      const { applicationId } = await getLogicFunction(firstFunctionId);
      const findReplacedIds = async () =>
        (
          await driver.findReplacedLogicFunctions({
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            applicationId,
          })
        )
          .map(({ id }) => id)
          .sort();
      const runOnWorkspace = async (
        command: Pick<
          DeleteReplacedLogicFunctionLambdasCommand,
          'runOnWorkspace'
        >,
        dryRun = false,
      ) =>
        command.runOnWorkspace({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          options: { dryRun },
          index: 0,
          total: 1,
        });
      const executorService =
        getAppProviderByClassName<LogicFunctionExecutorService>(
          'LogicFunctionExecutorService',
        );
      const workspaceCacheService =
        getAppProviderByClassName<WorkspaceCacheService>(
          'WorkspaceCacheService',
        );
      const workspaceIteratorService =
        getAppProviderByClassName<WorkspaceIteratorService>(
          'WorkspaceIteratorService',
        );
      const deleteCommand = new DeleteReplacedLogicFunctionLambdasCommand(
        workspaceIteratorService,
        getAppProviderByClassName<LogicFunctionDriverFactory>(
          'LogicFunctionDriverFactory',
        ),
        executorService,
        workspaceCacheService,
      );
      const restoreCommand = new RestoreLogicFunctionLambdasCommand(
        workspaceIteratorService,
        executorService,
        workspaceCacheService,
        global.app.get(getQueueToken(MessageQueue.lambdaManagementQueue), {
          strict: false,
        }),
      );

      await runOnWorkspace(restoreCommand);
      await waitForAllJobsToFinish();
      expect(await findReplacedIds()).toEqual([firstId, secondId].sort());

      await runOnWorkspace(deleteCommand, true);
      expect(await findReplacedIds()).toEqual([firstId, secondId].sort());

      await runOnWorkspace(deleteCommand);
      await expect(getLambda(firstId)).rejects.toThrow(
        ResourceNotFoundException,
      );
      await expect(getLambda(secondId)).rejects.toThrow(
        ResourceNotFoundException,
      );
      expect(await runFunction(secondFunctionId)).toMatchObject({
        data: { ranBundle: 'second upgraded' },
      });

      await runOnWorkspace(restoreCommand);
      await waitForAllJobsToFinish();
      await deleteApplicationLambda();
      expect(await findReplacedIds()).toEqual([]);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );
});
