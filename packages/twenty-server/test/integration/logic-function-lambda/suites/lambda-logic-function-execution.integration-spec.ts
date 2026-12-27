import { randomUUID } from 'crypto';

import {
  paginateListFunctions,
  ResourceNotFoundException,
  waitUntilFunctionUpdatedV2,
} from '@aws-sdk/client-lambda';
import { DEPENDENCY_LAYER_FIXTURE } from 'test/integration/logic-function-lambda/constants/dependency-layer-fixture.constant';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { clearCachedLambdaFunctions } from 'test/integration/logic-function-lambda/utils/clear-cached-lambda-functions.util';
import { getWorkspaceCustomFlatApplication } from 'test/integration/logic-function-lambda/utils/get-workspace-custom-flat-application.util';
import { installStubExecutor } from 'test/integration/logic-function-lambda/utils/install-stub-executor.util';
import { publishDependencyLayerFixture } from 'test/integration/logic-function-lambda/utils/publish-dependency-layer-fixture.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { executeLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/execute-logic-function.util';
import { updateLogicFunctionSource } from 'test/integration/metadata/suites/logic-function/utils/update-logic-function-source.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteConfigVariable } from 'test/integration/twenty-config/utils/delete-config-variable.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { NON_PERSISTED_EXECUTOR_NAME_PREFIXES } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/non-persisted-executor-name-prefixes';
import {
  BUILDER_FUNCTION_NAME_PREFIX,
  LAMBDA_EXECUTOR_VERSION,
  LAMBDA_EXECUTOR_VERSION_TAG,
  LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG,
  PREBUILT_BUNDLE_FILE_NAME,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { SDK_CLIENT_GENERATOR_FUNCTION_NAME_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/sdk-client-generation-lambda.constant';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { getWorkflowCodeStepLogicFunctionId } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/get-workflow-code-step-logic-function-id.util';
import { type SdkClientGenerationService } from 'src/engine/core-modules/sdk-client/sdk-client-generation.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import {
  LogicFunctionEntity,
  LogicFunctionExecutionMode,
  LOGIC_FUNCTION_RUNTIME,
} from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type LogicFunctionFromSourceService } from 'src/engine/metadata-modules/logic-function/services/logic-function-from-source.service';
import { type CodeStepRunnerService } from 'src/modules/workflow/workflow-executor/workflow-actions/code/services/code-step-runner.service';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const LAMBDA_TEST_TIMEOUT_MS = 300_000;

const LAYER_PROBE_SOURCE = `import { createHash } from 'crypto';
import { readFile } from 'fs/promises';
import { greeting } from '${DEPENDENCY_LAYER_FIXTURE.packageName}';

export const main = async (): Promise<object> => ({
  greeting,
  sdkClientCoreChecksum: createHash('sha256')
    .update(await readFile('/opt/nodejs/node_modules/twenty-client-sdk/dist/core.mjs'))
    .digest('hex'),
});`;

const THROWING_SOURCE = `export const main = async (): Promise<object> => {
  throw new Error('Lambda handler failure');
};`;

const SLOW_SOURCE = `export const main = async (): Promise<object> => {
  await new Promise((resolve) => setTimeout(resolve, 30_000));
  return { finished: true };
};`;

const GREETING_CODE_STEP_SOURCE = `export const main = async (params: { name: string }): Promise<object> => ({
  greeting: \`Hi \${params.name}\`,
  literal: '{{trigger.name}}',
});`;

const NODE_VERSION_SOURCE = `export const main = async (): Promise<object> => ({
  nodeMajorVersion: Number(process.versions.node.split('.')[0]),
});`;

const BUNDLE_LOCATION_SOURCE = `export const main = async (): Promise<object> => ({
  bundleLocation: import.meta.url,
});`;

const LIVE_BUNDLE_LOCATION = expect.stringContaining('/tmp/');

const buildVersionedSource = (version: number) =>
  `export const main = async (): Promise<object> => ({ version: ${version} });`;

const STUB_EXECUTOR_RESULT = { executor: 'stub' };

describe('Logic functions on the Lambda driver (integration)', () => {
  let flociLambdaDriver: FlociLambdaDriver;
  const createdLogicFunctionIds: string[] = [];

  const createLogicFunction = async ({
    sourceHandlerCode,
    timeoutSeconds,
  }: { sourceHandlerCode?: string; timeoutSeconds?: number } = {}) => {
    const { data } = await createOneLogicFunction({
      input: { name: `Lambda driver ${randomUUID()}`, timeoutSeconds },
      expectToFail: false,
    });
    const logicFunctionId: string = data.createOneLogicFunction.id;

    createdLogicFunctionIds.push(logicFunctionId);

    if (isDefined(sourceHandlerCode)) {
      await updateLogicFunctionSource({
        input: { id: logicFunctionId, update: { sourceHandlerCode } },
        expectToFail: false,
      });
    }

    return logicFunctionId;
  };

  const runLogicFunction = async (logicFunctionId: string) => {
    const { data } = await executeLogicFunction({
      input: { id: logicFunctionId, payload: {} },
      expectToFail: false,
    });

    return data.executeOneLogicFunction;
  };

  const runLayerProbe = async (logicFunctionId: string) => {
    const result = await runLogicFunction(logicFunctionId);

    if (result.status !== LogicFunctionExecutionStatus.SUCCESS) {
      throw new Error(JSON.stringify(result.error, null, 2));
    }

    return result.data;
  };

  const getCurrentSdkClientCoreChecksum = async () =>
    (await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID))
      .sdkClientCoreChecksum;

  const regenerateSdkClient = async () => {
    const customFlatApplication = await getWorkspaceCustomFlatApplication(
      SEED_APPLE_WORKSPACE_ID,
    );

    await getAppProviderByClassName<SdkClientGenerationService>(
      'SdkClientGenerationService',
    ).generateSdkClientForApplication({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: customFlatApplication.id,
      applicationUniversalIdentifier: customFlatApplication.universalIdentifier,
    });
  };

  const runCodeStep = async ({
    code,
    payload = {},
  }: {
    code: string;
    payload?: object;
  }) =>
    getAppProviderByClassName<CodeStepRunnerService>(
      'CodeStepRunnerService',
    ).run({
      flatApplication: await getWorkspaceCustomFlatApplication(
        SEED_APPLE_WORKSPACE_ID,
      ),
      code,
      payload,
      authContext: buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
    });

  beforeAll(async () => {
    flociLambdaDriver = await switchToFlociLambdaDriver();

    await publishDependencyLayerFixture({
      lambdaClient: flociLambdaDriver.lambdaClient,
      resourceNamespace: flociLambdaDriver.resourceNamespace,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    await regenerateSdkClient();
  }, LAMBDA_TEST_TIMEOUT_MS);

  afterAll(async () => {
    for (const logicFunctionId of createdLogicFunctionIds) {
      await deleteLogicFunction({
        input: { id: logicFunctionId },
        expectToFail: false,
      }).catch(() => undefined);
    }

    await waitForAllJobsToFinish();
    await flociLambdaDriver?.restore();
  }, LAMBDA_TEST_TIMEOUT_MS);

  it(
    'runs a function with its dependency and SDK layers mounted',
    async () => {
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: LAYER_PROBE_SOURCE,
      });

      expect(await runLayerProbe(logicFunctionId)).toEqual({
        greeting: DEPENDENCY_LAYER_FIXTURE.greeting,
        sdkClientCoreChecksum: await getCurrentSdkClientCoreChecksum(),
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'runs the new code once the source is updated',
    async () => {
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: buildVersionedSource(1),
      });

      expect((await runLogicFunction(logicFunctionId)).data).toEqual({
        version: 1,
      });

      await updateLogicFunctionSource({
        input: {
          id: logicFunctionId,
          update: { sourceHandlerCode: buildVersionedSource(2) },
        },
        expectToFail: false,
      });

      expect((await runLogicFunction(logicFunctionId)).data).toEqual({
        version: 2,
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'reports the error thrown by the handler',
    async () => {
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: THROWING_SOURCE,
      });

      const result = await runLogicFunction(logicFunctionId);

      expect(result.status).toBe(LogicFunctionExecutionStatus.ERROR);
      expect(result.data).toBeNull();
      expect(result.error).toMatchObject({
        errorType: 'Error',
        errorMessage: expect.stringContaining('Lambda handler failure'),
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'stops waiting for a handler that runs past its timeout',
    async () => {
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: SLOW_SOURCE,
        timeoutSeconds: 2,
      });

      const result = await runLogicFunction(logicFunctionId);

      expect(result.status).toBe(LogicFunctionExecutionStatus.ERROR);
      expect(result.error).toMatchObject({ errorType: 'TimeoutError' });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'rebuilds its Lambda on the run after it was deleted outside of Twenty',
    async () => {
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: buildVersionedSource(1),
      });

      await runLogicFunction(logicFunctionId);
      await runLogicFunction(logicFunctionId);
      await flociLambdaDriver.lambdaClient.deleteFunction({
        FunctionName: logicFunctionId,
      });

      const { errors } = await executeLogicFunction({
        input: { id: logicFunctionId, payload: {} },
        expectToFail: true,
      });

      expect(errors).toBeDefined();

      const result = await runLogicFunction(logicFunctionId);

      expect(result.status).toBe(LogicFunctionExecutionStatus.SUCCESS);
      expect(result.data).toEqual({ version: 1 });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'moves a Lambda still on an older runtime onto the current one',
    async () => {
      const { lambdaClient } = flociLambdaDriver;
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: NODE_VERSION_SOURCE,
      });

      await runLogicFunction(logicFunctionId);
      await lambdaClient.updateFunctionConfiguration({
        FunctionName: logicFunctionId,
        Runtime: 'nodejs22.x',
      });
      await waitUntilFunctionUpdatedV2(
        { client: lambdaClient, maxWaitTime: 60 },
        { FunctionName: logicFunctionId },
      );
      await clearCachedLambdaFunctions();

      expect((await runLogicFunction(logicFunctionId)).data).toEqual({
        nodeMajorVersion: 26,
      });
      expect(
        (await lambdaClient.getFunction({ FunctionName: logicFunctionId }))
          .Configuration?.Runtime,
      ).toBe(LOGIC_FUNCTION_RUNTIME);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  describe('with Lambda VPC settings', () => {
    const SUBNET_IDS = ['subnet-0a1', 'subnet-0b2'];
    const vpcConfigVariables: Record<string, string[]> = {
      LOGIC_FUNCTION_LAMBDA_SUBNET_IDS: SUBNET_IDS,
      LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS: ['sg-0c3'],
    };
    let egressProxyConfigVariables: Record<string, string>;
    let originalAllowedOutboundHosts: string[] | null;

    const setConfigVariables = async (
      variables: Record<string, string | string[]>,
    ) => {
      for (const [key, value] of Object.entries(variables)) {
        await updateConfigVariable({ input: { key, value } });
      }
    };

    const deleteConfigVariables = async (
      variables: Record<string, string | string[]>,
    ) => {
      for (const key of Object.keys(variables)) {
        await deleteConfigVariable({ input: { key } });
      }
    };

    const setDeclaredHosts = async (allowedOutboundHosts: string[] | null) => {
      await getCoreRepository<ApplicationEntity>(ApplicationEntity).update(
        {
          id: (await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID))
            .id,
        },
        { allowedOutboundHosts },
      );
      await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID);
    };

    const getSubnetIdsOfFunctionsNamed = async (resourceNamePrefix: string) => {
      const subnetIds: string[][] = [];

      for await (const page of paginateListFunctions(
        { client: flociLambdaDriver.lambdaClient },
        {},
      )) {
        for (const lambdaFunction of page.Functions ?? []) {
          if (
            lambdaFunction.FunctionName?.startsWith(`${resourceNamePrefix}-`)
          ) {
            subnetIds.push(lambdaFunction.VpcConfig?.SubnetIds ?? []);
          }
        }
      }

      return subnetIds;
    };

    beforeAll(async () => {
      const { privateKey } = await crypto.subtle.generateKey('Ed25519', true, [
        'sign',
        'verify',
      ]);

      egressProxyConfigVariables = {
        LOGIC_FUNCTION_EGRESS_PROXY_URL: 'http://127.0.0.1:3128',
        LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY: Buffer.from(
          await crypto.subtle.exportKey('pkcs8', privateKey),
        ).toString('base64'),
      };
      originalAllowedOutboundHosts = (
        await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
      ).allowedOutboundHosts;
    }, LAMBDA_TEST_TIMEOUT_MS);

    beforeEach(async () => {
      await setConfigVariables(vpcConfigVariables);
      await clearCachedLambdaFunctions();
    }, LAMBDA_TEST_TIMEOUT_MS);

    afterEach(async () => {
      await setDeclaredHosts(originalAllowedOutboundHosts);
      await deleteConfigVariables({
        ...vpcConfigVariables,
        ...egressProxyConfigVariables,
      });
    }, LAMBDA_TEST_TIMEOUT_MS);

    it(
      'keeps a Lambda in the configured subnets only while its runs go through the egress proxy',
      async () => {
        const logicFunctionId = await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(1),
        });
        const runAndGetSubnetIds = async () => {
          expect((await runLogicFunction(logicFunctionId)).data).toEqual({
            version: 1,
          });

          return (
            (
              await flociLambdaDriver.lambdaClient.getFunction({
                FunctionName: logicFunctionId,
              })
            ).Configuration?.VpcConfig?.SubnetIds ?? []
          );
        };

        await setDeclaredHosts(['api.example.com']);

        expect(await runAndGetSubnetIds()).toEqual([]);

        await setConfigVariables(egressProxyConfigVariables);

        expect(await runAndGetSubnetIds()).toEqual(SUBNET_IDS);

        await setDeclaredHosts(null);

        expect(await runAndGetSubnetIds()).toEqual([]);

        await setDeclaredHosts(['api.example.com']);
        await deleteConfigVariables(egressProxyConfigVariables);

        expect(await runAndGetSubnetIds()).toEqual([]);
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );

    it(
      'builds code and generates the SDK client in Lambdas in the VPC once the egress proxy is configured',
      async () => {
        await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(1),
        });
        await regenerateSdkClient();

        expect(
          await getSubnetIdsOfFunctionsNamed(BUILDER_FUNCTION_NAME_PREFIX),
        ).not.toContainEqual(SUBNET_IDS);
        expect(
          await getSubnetIdsOfFunctionsNamed(
            SDK_CLIENT_GENERATOR_FUNCTION_NAME_PREFIX,
          ),
        ).not.toContainEqual(SUBNET_IDS);

        await setConfigVariables(egressProxyConfigVariables);

        const logicFunctionId = await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(2),
        });

        expect((await runLogicFunction(logicFunctionId)).data).toEqual({
          version: 2,
        });

        await regenerateSdkClient();

        expect(
          await getSubnetIdsOfFunctionsNamed(BUILDER_FUNCTION_NAME_PREFIX),
        ).toContainEqual(SUBNET_IDS);
        expect(
          await getSubnetIdsOfFunctionsNamed(
            SDK_CLIENT_GENERATOR_FUNCTION_NAME_PREFIX,
          ),
        ).toContainEqual(SUBNET_IDS);
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );
  });

  it(
    'moves every function of the application to a regenerated SDK client',
    async () => {
      const firstLogicFunctionId = await createLogicFunction({
        sourceHandlerCode: LAYER_PROBE_SOURCE,
      });
      const siblingLogicFunctionId = await createLogicFunction({
        sourceHandlerCode: LAYER_PROBE_SOURCE,
      });

      const previousSdkClientCoreChecksum =
        await getCurrentSdkClientCoreChecksum();

      expect(await runLayerProbe(firstLogicFunctionId)).toMatchObject({
        sdkClientCoreChecksum: previousSdkClientCoreChecksum,
      });
      expect(await runLayerProbe(siblingLogicFunctionId)).toMatchObject({
        sdkClientCoreChecksum: previousSdkClientCoreChecksum,
      });

      const { data } = await createOneObjectMetadata({
        input: {
          nameSingular: 'lambdaSdkRegenerationProbe',
          namePlural: 'lambdaSdkRegenerationProbes',
          labelSingular: 'Lambda SDK regeneration probe',
          labelPlural: 'Lambda SDK regeneration probes',
          icon: 'IconCode',
        },
        expectToFail: false,
      });
      const objectMetadataId: string = data.createOneObject.id;

      try {
        await regenerateSdkClient();

        const regeneratedSdkClientCoreChecksum =
          await getCurrentSdkClientCoreChecksum();

        expect(regeneratedSdkClientCoreChecksum).not.toBe(
          previousSdkClientCoreChecksum,
        );
        expect(await runLayerProbe(firstLogicFunctionId)).toMatchObject({
          sdkClientCoreChecksum: regeneratedSdkClientCoreChecksum,
        });
        expect(await runLayerProbe(siblingLogicFunctionId)).toMatchObject({
          sdkClientCoreChecksum: regeneratedSdkClientCoreChecksum,
        });
      } finally {
        await updateOneObjectMetadata({
          input: {
            idToUpdate: objectMetadataId,
            updatePayload: { isActive: false },
          },
          expectToFail: false,
        });
        await deleteOneObjectMetadata({
          input: { idToDelete: objectMetadataId },
        });
      }
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'installs a prebuilt bundle once and serves later runs from it',
    async () => {
      const { lambdaClient } = flociLambdaDriver;
      const logicFunctionId = await createLogicFunction();
      const logicFunctionRepository =
        getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity);

      await logicFunctionRepository.update(
        { id: logicFunctionId },
        { executionMode: LogicFunctionExecutionMode.PREBUILT },
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatLogicFunctionMaps',
      ]);

      const runPrebuilt = () =>
        getAppProviderByClassName<LogicFunctionExecutorService>(
          'LogicFunctionExecutorService',
        ).execute({
          logicFunctionId,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          payload: { a: 'prebuilt', b: 1 },
          authContext: buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
        });

      expect(await runPrebuilt()).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
        data: { message: 'Hello, input: prebuilt and 1' },
      });

      const { checksum } = await logicFunctionRepository.findOneByOrFail({
        id: logicFunctionId,
      });
      const installedLambda = await lambdaClient.getFunction({
        FunctionName: logicFunctionId,
      });

      expect(installedLambda.Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]).toBe(
        checksum,
      );

      expect(await runPrebuilt()).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
      });
      expect(
        (await lambdaClient.getFunction({ FunctionName: logicFunctionId }))
          .Configuration?.LastModified,
      ).toBe(installedLambda.Configuration?.LastModified);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'runs a new bundle LIVE while its install is queued, then serves it from the Lambda',
    async () => {
      const { lambdaClient } = flociLambdaDriver;
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: BUNDLE_LOCATION_SOURCE,
      });
      const logicFunctionRepository =
        getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity);
      const getInstalledChecksum = async () =>
        (await lambdaClient.getFunction({ FunctionName: logicFunctionId }))
          .Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG];
      const setPrebuilt = async () => {
        await logicFunctionRepository.update(
          { id: logicFunctionId },
          { executionMode: LogicFunctionExecutionMode.PREBUILT },
        );
        await getAppProviderByClassName<WorkspaceCacheService>(
          'WorkspaceCacheService',
        ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
          'flatLogicFunctionMaps',
        ]);
      };

      expect((await runLogicFunction(logicFunctionId)).data).toEqual({
        bundleLocation: LIVE_BUNDLE_LOCATION,
      });
      expect(await getInstalledChecksum()).toBe('');

      await setPrebuilt();

      expect((await runLogicFunction(logicFunctionId)).data).toEqual({
        bundleLocation: LIVE_BUNDLE_LOCATION,
      });

      await waitForAllJobsToFinish();

      const { checksum } = await logicFunctionRepository.findOneByOrFail({
        id: logicFunctionId,
      });

      expect(await getInstalledChecksum()).toBe(checksum);
      expect((await runLogicFunction(logicFunctionId)).data).toEqual({
        bundleLocation: expect.stringContaining(PREBUILT_BUNDLE_FILE_NAME),
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'runs a PREBUILT function on demand from its installed bundle',
    async () => {
      const logicFunctionId = await createLogicFunction();
      const logicFunctionRepository =
        getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity);

      await logicFunctionRepository.update(
        { id: logicFunctionId },
        { executionMode: LogicFunctionExecutionMode.PREBUILT },
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatLogicFunctionMaps',
      ]);

      expect(await runLogicFunction(logicFunctionId)).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
      });

      const { checksum } = await logicFunctionRepository.findOneByOrFail({
        id: logicFunctionId,
      });
      const lambda = await flociLambdaDriver.lambdaClient.getFunction({
        FunctionName: logicFunctionId,
      });

      expect(lambda.Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]).toBe(checksum);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'tags its Lambda with the checksum of the installed bundle, not the one stored on the function',
    async () => {
      const logicFunctionId = await createLogicFunction();
      const logicFunctionRepository =
        getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity);
      const { checksum } = await logicFunctionRepository.findOneByOrFail({
        id: logicFunctionId,
      });
      const getInstalledChecksum = async () =>
        (
          await flociLambdaDriver.lambdaClient.getFunction({
            FunctionName: logicFunctionId,
          })
        ).Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG];

      await logicFunctionRepository.update(
        { id: logicFunctionId },
        {
          executionMode: LogicFunctionExecutionMode.PREBUILT,
          checksum: 'checksum-of-another-build',
        },
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatLogicFunctionMaps',
      ]);

      expect(await runLogicFunction(logicFunctionId)).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
      });
      expect(await getInstalledChecksum()).toBe(checksum);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  describe('executor version', () => {
    const getLambda = (logicFunctionId: string) =>
      flociLambdaDriver.lambdaClient.getFunction({
        FunctionName: logicFunctionId,
      });

    const replaceExecutorWithStub = (logicFunctionId: string) =>
      installStubExecutor({
        lambdaClient: flociLambdaDriver.lambdaClient,
        functionName: logicFunctionId,
        result: STUB_EXECUTOR_RESULT,
      });

    const tagExecutorVersion = async (
      logicFunctionId: string,
      executorVersion: number,
    ) => {
      await flociLambdaDriver.lambdaClient.tagResource({
        Resource: (await getLambda(logicFunctionId)).Configuration?.FunctionArn,
        Tags: { [LAMBDA_EXECUTOR_VERSION_TAG]: String(executorVersion) },
      });
      await clearCachedLambdaFunctions();
    };

    const setPrebuiltExecutionMode = async (logicFunctionId: string) => {
      await getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity).update(
        { id: logicFunctionId },
        { executionMode: LogicFunctionExecutionMode.PREBUILT },
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatLogicFunctionMaps',
      ]);
    };

    it(
      'redeploys the executor of a LIVE function on an older version',
      async () => {
        const logicFunctionId = await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(1),
        });

        await runLogicFunction(logicFunctionId);
        await replaceExecutorWithStub(logicFunctionId);
        await tagExecutorVersion(logicFunctionId, LAMBDA_EXECUTOR_VERSION - 1);

        expect((await runLogicFunction(logicFunctionId)).data).toEqual({
          version: 1,
        });
        expect(
          (await getLambda(logicFunctionId)).Tags?.[
            LAMBDA_EXECUTOR_VERSION_TAG
          ],
        ).toBe(String(LAMBDA_EXECUTOR_VERSION));
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );

    it(
      'redeploys the executor of a LIVE function with no version tag',
      async () => {
        const logicFunctionId = await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(1),
        });

        await runLogicFunction(logicFunctionId);
        await replaceExecutorWithStub(logicFunctionId);
        await flociLambdaDriver.lambdaClient.untagResource({
          Resource: (await getLambda(logicFunctionId)).Configuration
            ?.FunctionArn,
          TagKeys: [LAMBDA_EXECUTOR_VERSION_TAG],
        });
        await clearCachedLambdaFunctions();

        expect((await runLogicFunction(logicFunctionId)).data).toEqual({
          version: 1,
        });
        expect(
          (await getLambda(logicFunctionId)).Tags?.[
            LAMBDA_EXECUTOR_VERSION_TAG
          ],
        ).toBe(String(LAMBDA_EXECUTOR_VERSION));
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );

    it(
      'leaves an executor on a newer version alone',
      async () => {
        const logicFunctionId = await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(1),
        });

        await runLogicFunction(logicFunctionId);
        await replaceExecutorWithStub(logicFunctionId);
        await tagExecutorVersion(logicFunctionId, LAMBDA_EXECUTOR_VERSION + 1);

        expect((await runLogicFunction(logicFunctionId)).data).toEqual(
          STUB_EXECUTOR_RESULT,
        );
        expect(
          (await getLambda(logicFunctionId)).Tags?.[
            LAMBDA_EXECUTOR_VERSION_TAG
          ],
        ).toBe(String(LAMBDA_EXECUTOR_VERSION + 1));
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );

    it(
      'reinstalls the bundle of a PREBUILT function on an older version',
      async () => {
        const logicFunctionId = await createLogicFunction({
          sourceHandlerCode: buildVersionedSource(1),
        });

        await setPrebuiltExecutionMode(logicFunctionId);
        await runLogicFunction(logicFunctionId);
        await replaceExecutorWithStub(logicFunctionId);
        await tagExecutorVersion(logicFunctionId, LAMBDA_EXECUTOR_VERSION - 1);

        expect((await runLogicFunction(logicFunctionId)).data).toEqual({
          version: 1,
        });

        const { checksum } = await getCoreRepository<LogicFunctionEntity>(
          LogicFunctionEntity,
        ).findOneByOrFail({ id: logicFunctionId });

        expect((await getLambda(logicFunctionId)).Tags).toMatchObject({
          [LAMBDA_EXECUTOR_VERSION_TAG]: String(LAMBDA_EXECUTOR_VERSION),
          [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]: checksum,
        });
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );
  });

  it(
    'deletes its Lambda when the logic function is deleted',
    async () => {
      const logicFunctionId = await createLogicFunction({
        sourceHandlerCode: buildVersionedSource(1),
      });

      await runLogicFunction(logicFunctionId);
      await deleteLogicFunction({
        input: { id: logicFunctionId },
        expectToFail: false,
      });
      createdLogicFunctionIds.splice(
        createdLogicFunctionIds.indexOf(logicFunctionId),
        1,
      );
      await waitForAllJobsToFinish();

      await expect(
        flociLambdaDriver.lambdaClient.getFunction({
          FunctionName: logicFunctionId,
        }),
      ).rejects.toThrow(ResourceNotFoundException);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'runs inline code steps on the shared code step Lambda, switching between their builds',
    async () => {
      expect(
        await runCodeStep({
          code: GREETING_CODE_STEP_SOURCE,
          payload: { name: 'Acme' },
        }),
      ).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
        data: { greeting: 'Hi Acme', literal: '{{trigger.name}}' },
      });
      expect(
        await runCodeStep({ code: buildVersionedSource(2) }),
      ).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
        data: { version: 2 },
      });
      expect(
        await runCodeStep({
          code: GREETING_CODE_STEP_SOURCE,
          payload: { name: 'Bob' },
        }),
      ).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
        data: { greeting: 'Hi Bob' },
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'keeps the code step Lambda apart from a logic function created with its id',
    async () => {
      const { lambdaClient } = flociLambdaDriver;
      const codeStepExecutorId = getWorkflowCodeStepLogicFunctionId({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationUniversalIdentifier: (
          await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
        ).universalIdentifier,
      });
      const codeStepFunctionName = getLambdaExecutorFunctionName({
        id: codeStepExecutorId,
        executorNamePrefix:
          NON_PERSISTED_EXECUTOR_NAME_PREFIXES.WORKFLOW_CODE_STEP,
      });

      try {
        expect(
          await runCodeStep({ code: buildVersionedSource(1) }),
        ).toMatchObject({ data: { version: 1 } });

        const codeStepLambda = await lambdaClient.getFunction({
          FunctionName: codeStepFunctionName,
        });

        await createOneLogicFunction({
          input: { id: codeStepExecutorId, name: `Claim ${randomUUID()}` },
          expectToFail: false,
        });
        await updateLogicFunctionSource({
          input: {
            id: codeStepExecutorId,
            update: { sourceHandlerCode: buildVersionedSource(2) },
          },
          expectToFail: false,
        });

        expect((await runLogicFunction(codeStepExecutorId)).data).toEqual({
          version: 2,
        });

        await deleteLogicFunction({
          input: { id: codeStepExecutorId },
          expectToFail: false,
        });
        await waitForAllJobsToFinish();

        expect(
          (
            await lambdaClient.getFunction({
              FunctionName: codeStepFunctionName,
            })
          ).Configuration?.LastModified,
        ).toBe(codeStepLambda.Configuration?.LastModified);
        expect(
          await runCodeStep({ code: buildVersionedSource(1) }),
        ).toMatchObject({ data: { version: 1 } });
      } finally {
        await getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity)
          .delete({ id: codeStepExecutorId })
          .catch(() => undefined);
      }
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'keeps the code step Lambda when another workspace creates and deletes a logic function with its id',
    async () => {
      const { lambdaClient } = flociLambdaDriver;
      const logicFunctionFromSourceService =
        getAppProviderByClassName<LogicFunctionFromSourceService>(
          'LogicFunctionFromSourceService',
        );
      const codeStepExecutorId = getWorkflowCodeStepLogicFunctionId({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationUniversalIdentifier: (
          await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
        ).universalIdentifier,
      });
      const codeStepFunctionName = getLambdaExecutorFunctionName({
        id: codeStepExecutorId,
        executorNamePrefix:
          NON_PERSISTED_EXECUTOR_NAME_PREFIXES.WORKFLOW_CODE_STEP,
      });

      try {
        expect(
          await runCodeStep({ code: buildVersionedSource(1) }),
        ).toMatchObject({ data: { version: 1 } });

        const codeStepLambda = await lambdaClient.getFunction({
          FunctionName: codeStepFunctionName,
        });

        await logicFunctionFromSourceService.createOneFromSource({
          input: { id: codeStepExecutorId, name: `Claim ${randomUUID()}` },
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        });
        await logicFunctionFromSourceService.deleteOneWithSource({
          id: codeStepExecutorId,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        });
        await waitForAllJobsToFinish();

        expect(
          (
            await lambdaClient.getFunction({
              FunctionName: codeStepFunctionName,
            })
          ).Configuration?.LastModified,
        ).toBe(codeStepLambda.Configuration?.LastModified);
        expect(
          await runCodeStep({ code: buildVersionedSource(1) }),
        ).toMatchObject({ data: { version: 1 } });
      } finally {
        await getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity)
          .delete({ id: codeStepExecutorId })
          .catch(() => undefined);
      }
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'runs an inline code step with the dependency and SDK layers mounted',
    async () => {
      const result = await runCodeStep({ code: LAYER_PROBE_SOURCE });

      expect(result).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
        data: {
          greeting: DEPENDENCY_LAYER_FIXTURE.greeting,
          sdkClientCoreChecksum: await getCurrentSdkClientCoreChecksum(),
        },
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'reports an inline code step that throws or does not compile',
    async () => {
      expect(await runCodeStep({ code: THROWING_SOURCE })).toMatchObject({
        status: LogicFunctionExecutionStatus.ERROR,
        error: {
          errorMessage: expect.stringContaining('Lambda handler failure'),
        },
      });
      expect(
        await runCodeStep({ code: 'export const main = (' }),
      ).toMatchObject({
        status: LogicFunctionExecutionStatus.ERROR,
        error: { errorType: 'BuildError' },
      });
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );
});
