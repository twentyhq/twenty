import { paginateListFunctions } from '@aws-sdk/client-lambda';
import { NETWORK_PROBE_ISOLATED_FUNCTION } from 'test/integration/isolated-function/constants/network-probe-isolated-function.constant';
import { createIsolatedFunctionService } from 'test/integration/isolated-function/utils/create-isolated-function-service.util';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { clearCachedLambdaFunctions } from 'test/integration/logic-function-lambda/utils/clear-cached-lambda-functions.util';
import { startRefusingEgressProxy } from 'test/integration/logic-function-lambda/utils/start-refusing-egress-proxy.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { deleteConfigVariable } from 'test/integration/twenty-config/utils/delete-config-variable.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';

import { IsolatedFunctionExceptionCode } from 'src/engine/core-modules/isolated-function/exceptions/isolated-function.exception';
import { type IsolatedFunctionService } from 'src/engine/core-modules/isolated-function/services/isolated-function.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const LAMBDA_TEST_TIMEOUT_MS = 300_000;
const SUBNET_IDS = ['subnet-0a1', 'subnet-0b2'];

describe('Isolated function on the Lambda driver', () => {
  let flociLambdaDriver: FlociLambdaDriver;
  let egressProxy: Awaited<ReturnType<typeof startRefusingEgressProxy>>;
  let isolatedFunctionService: IsolatedFunctionService;

  const getSubnetIdsOfProbeFunctions = async () => {
    const subnetIds: string[][] = [];

    for await (const page of paginateListFunctions(
      { client: flociLambdaDriver.lambdaClient },
      {},
    )) {
      for (const lambdaFunction of page.Functions ?? []) {
        if (
          lambdaFunction.FunctionName?.startsWith(
            `${NETWORK_PROBE_ISOLATED_FUNCTION.name}-`,
          )
        ) {
          subnetIds.push(lambdaFunction.VpcConfig?.SubnetIds ?? []);
        }
      }
    }

    return subnetIds;
  };

  beforeAll(async () => {
    jest.useRealTimers();
    egressProxy = await startRefusingEgressProxy();
    flociLambdaDriver = await switchToFlociLambdaDriver();
    isolatedFunctionService = await createIsolatedFunctionService();
  }, LAMBDA_TEST_TIMEOUT_MS);

  afterAll(async () => {
    await flociLambdaDriver?.restore();
    await egressProxy?.stop();
  }, LAMBDA_TEST_TIMEOUT_MS);

  it(
    'refuses to run while the Lambda would have open internet access',
    async () => {
      await expect(
        isolatedFunctionService.invoke({
          isolatedFunction: NETWORK_PROBE_ISOLATED_FUNCTION,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          payload: { message: 'hello', urlToFetch: 'https://example.com/' },
          isolation: { egress: { type: 'denyAll' } },
        }),
      ).rejects.toMatchObject({
        code: IsolatedFunctionExceptionCode.ISOLATION_NOT_ENFORCEABLE,
      });
      expect(await getSubnetIdsOfProbeFunctions()).toEqual([]);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  describe('with the Lambda VPC and egress proxy configured', () => {
    const networkConfigVariables: Record<string, string | string[]> = {};

    beforeAll(async () => {
      const { privateKey } = await crypto.subtle.generateKey('Ed25519', true, [
        'sign',
        'verify',
      ]);

      networkConfigVariables.LOGIC_FUNCTION_LAMBDA_SUBNET_IDS = SUBNET_IDS;
      networkConfigVariables.LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS = [
        'sg-0c3',
      ];
      networkConfigVariables.LOGIC_FUNCTION_EGRESS_PROXY_URL = egressProxy.url;
      networkConfigVariables.LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY =
        Buffer.from(
          await crypto.subtle.exportKey('pkcs8', privateKey),
        ).toString('base64');

      for (const [key, value] of Object.entries(networkConfigVariables)) {
        await updateConfigVariable({ input: { key, value } });
      }

      await clearCachedLambdaFunctions();
    }, LAMBDA_TEST_TIMEOUT_MS);

    afterAll(async () => {
      for (const key of Object.keys(networkConfigVariables)) {
        await deleteConfigVariable({ input: { key } }).catch(() => undefined);
      }
    }, LAMBDA_TEST_TIMEOUT_MS);

    it(
      'runs the handler inside the VPC and sends its requests through the egress proxy',
      async () => {
        const result = await isolatedFunctionService.invoke({
          isolatedFunction: NETWORK_PROBE_ISOLATED_FUNCTION,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          payload: { message: 'hello', urlToFetch: 'https://example.com/' },
          isolation: {
            egress: {
              type: 'allowlist',
              allowedOutboundHosts: ['example.com'],
            },
          },
        });

        expect(result).toEqual({ message: 'hello', networkOutcome: 'blocked' });
        expect(await getSubnetIdsOfProbeFunctions()).toEqual([SUBNET_IDS]);
      },
      LAMBDA_TEST_TIMEOUT_MS,
    );
  });
});
