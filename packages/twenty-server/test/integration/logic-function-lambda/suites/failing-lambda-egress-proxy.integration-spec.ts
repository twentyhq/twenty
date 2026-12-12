import { randomUUID } from 'crypto';

import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { getWorkspaceCustomFlatApplication } from 'test/integration/logic-function-lambda/utils/get-workspace-custom-flat-application.util';
import { publishDependencyLayerFixture } from 'test/integration/logic-function-lambda/utils/publish-dependency-layer-fixture.util';
import { startRefusingEgressProxy } from 'test/integration/logic-function-lambda/utils/start-refusing-egress-proxy.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { executeLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/execute-logic-function.util';
import { updateLogicFunctionSource } from 'test/integration/metadata/suites/logic-function/utils/update-logic-function-source.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { deleteConfigVariable } from 'test/integration/twenty-config/utils/delete-config-variable.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SETUP_TIMEOUT_MS = 900_000;
const TEST_TIMEOUT_MS = 300_000;

const UNCAUGHT_FETCH_SOURCE = `export const main = async (): Promise<object> => {
  await fetch('https://example.com/');

  return {};
};`;

const setDeclaredHosts = async (allowedOutboundHosts: string[] | null) => {
  const { id } = await getWorkspaceCustomFlatApplication(
    SEED_APPLE_WORKSPACE_ID,
  );

  await getCoreRepository<ApplicationEntity>(ApplicationEntity).update(
    { id },
    { allowedOutboundHosts },
  );
  await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID);
};

const setEgressProxyFlag = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_LOGIC_FUNCTION_EGRESS_PROXY_ENABLED,
    value,
    expectToFail: false,
  });

describe('Logic functions on the Lambda driver are refused by the egress proxy', () => {
  let flociLambdaDriver: FlociLambdaDriver;
  let egressProxy: Awaited<ReturnType<typeof startRefusingEgressProxy>>;
  let originalAllowedOutboundHosts: string[] | null;
  let logicFunctionId: string;
  const configVariables: Record<string, string> = {};

  beforeAll(async () => {
    egressProxy = await startRefusingEgressProxy();
    flociLambdaDriver = await switchToFlociLambdaDriver();

    const { privateKey } = await crypto.subtle.generateKey('Ed25519', true, [
      'sign',
      'verify',
    ]);

    configVariables.LOGIC_FUNCTION_EGRESS_PROXY_URL = egressProxy.url;
    configVariables.LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY = Buffer.from(
      await crypto.subtle.exportKey('pkcs8', privateKey),
    ).toString('base64');

    for (const [key, value] of Object.entries(configVariables)) {
      await updateConfigVariable({ input: { key, value } });
    }

    await setEgressProxyFlag(true);
    await publishDependencyLayerFixture({
      lambdaClient: flociLambdaDriver.lambdaClient,
      resourceNamespace: flociLambdaDriver.resourceNamespace,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    originalAllowedOutboundHosts = (
      await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
    ).allowedOutboundHosts;

    const { data } = await createOneLogicFunction({
      input: { name: `Egress proxy ${randomUUID()}` },
      expectToFail: false,
    });

    logicFunctionId = data.createOneLogicFunction.id;

    await updateLogicFunctionSource({
      input: {
        id: logicFunctionId,
        update: { sourceHandlerCode: UNCAUGHT_FETCH_SOURCE },
      },
      expectToFail: false,
    });
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await deleteLogicFunction({
      input: { id: logicFunctionId },
      expectToFail: false,
    }).catch(() => undefined);
    await setDeclaredHosts(originalAllowedOutboundHosts).catch(() => undefined);
    await setEgressProxyFlag(false).catch(() => undefined);

    for (const key of Object.keys(configVariables)) {
      await deleteConfigVariable({ input: { key } }).catch(() => undefined);
    }

    await waitForAllJobsToFinish();
    await flociLambdaDriver?.restore();
    await egressProxy?.stop();
  }, TEST_TIMEOUT_MS);

  it(
    'reports the refusal of an uncaught fetch in the run error',
    async () => {
      await setDeclaredHosts(['twenty.com']);

      const { data } = await executeLogicFunction({
        input: { id: logicFunctionId, payload: {} },
        expectToFail: false,
      });
      const result = data.executeOneLogicFunction;

      expect(result.status).toBe(LogicFunctionExecutionStatus.ERROR);
      expect({
        errorType: result.error?.errorType,
        errorMessage: result.error?.errorMessage,
      }).toMatchSnapshot();
      expect(result.logs).toContain(
        'Egress relay could not reach example.com:443: the egress proxy answered 403 Forbidden',
      );
    },
    TEST_TIMEOUT_MS,
  );
});
