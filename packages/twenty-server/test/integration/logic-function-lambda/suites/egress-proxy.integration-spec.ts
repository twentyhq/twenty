import { randomUUID } from 'crypto';

import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { getWorkspaceCustomFlatApplication } from 'test/integration/logic-function-lambda/utils/get-workspace-custom-flat-application.util';
import { publishDependencyLayerFixture } from 'test/integration/logic-function-lambda/utils/publish-dependency-layer-fixture.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { executeLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/execute-logic-function.util';
import { updateLogicFunctionSource } from 'test/integration/metadata/suites/logic-function/utils/update-logic-function-source.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { deleteConfigVariable } from 'test/integration/twenty-config/utils/delete-config-variable.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  type EgressProxyLogEvent,
  startEgressProxyContainer,
} from 'test/integration/utils/start-egress-proxy-container.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SETUP_TIMEOUT_MS = 900_000;
const TEST_TIMEOUT_MS = 300_000;
const DECLARED_HOST = 'twenty.com';
const UNDECLARED_HOST = 'example.com';

const OUTBOUND_REQUESTS_SOURCE = `import https from 'https';

type RequestError = { code?: string; cause?: { code?: string } };

const describeError = (error: RequestError): string =>
  error?.cause?.code ?? error?.code ?? String(error);

const fetchOutcome = (url: string): Promise<string> =>
  fetch(url).then((response) => \`status \${response.status}\`, describeError);

const selfMadeAgentOutcome = (url: string): Promise<string> =>
  new Promise((resolve) => {
    https
      .get(url, { agent: new https.Agent({ keepAlive: false }) }, (response) => {
        response.resume();
        resolve(\`status \${response.statusCode}\`);
      })
      .on('error', (error: RequestError) => resolve(describeError(error)));
  });

export const main = async (): Promise<object> => ({
  declaredHostThroughFetch: await fetchOutcome('https://${DECLARED_HOST}/'),
  declaredHostThroughSelfMadeAgent: await selfMadeAgentOutcome('https://${DECLARED_HOST}/'),
  undeclaredHostThroughFetch: await fetchOutcome('https://${UNDECLARED_HOST}/'),
});`;

const REACHED = expect.stringMatching(/^status \d+$/);

const exportKeyAsBase64 = async ({
  key,
  format,
}: {
  key: CryptoKey;
  format: 'pkcs8' | 'spki';
}) =>
  Buffer.from(await crypto.subtle.exportKey(format, key)).toString('base64');

describe('Logic functions of apps that declare hosts go through the egress proxy (integration)', () => {
  let flociLambdaDriver: FlociLambdaDriver;
  let egressProxy: Awaited<ReturnType<typeof startEgressProxyContainer>>;
  let originalAllowedOutboundHosts: string[] | null;
  const createdLogicFunctionIds: string[] = [];

  const setCustomApplicationAllowedOutboundHosts = async (
    allowedOutboundHosts: string[] | null,
  ) => {
    const { id } = await getWorkspaceCustomFlatApplication(
      SEED_APPLE_WORKSPACE_ID,
    );

    await getCoreRepository<ApplicationEntity>(ApplicationEntity).update(
      { id },
      { allowedOutboundHosts },
    );
    await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID);
  };

  const runOutboundRequests = async () => {
    const { data: created } = await createOneLogicFunction({
      input: { name: `Egress proxy ${randomUUID()}` },
      expectToFail: false,
    });
    const logicFunctionId: string = created.createOneLogicFunction.id;

    createdLogicFunctionIds.push(logicFunctionId);

    await updateLogicFunctionSource({
      input: {
        id: logicFunctionId,
        update: { sourceHandlerCode: OUTBOUND_REQUESTS_SOURCE },
      },
      expectToFail: false,
    });

    const { data } = await executeLogicFunction({
      input: { id: logicFunctionId, payload: {} },
      expectToFail: false,
    });

    return { logicFunctionId, result: data.executeOneLogicFunction };
  };

  // The proxy writes its log lines asynchronously, after the run has returned.
  const waitForLogEvents = async (
    isComplete: (logEvents: EgressProxyLogEvent[]) => boolean,
  ) => {
    for (let attempt = 0; attempt < 50; attempt++) {
      if (isComplete(egressProxy.logEvents)) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  };

  beforeAll(async () => {
    const { privateKey, publicKey } = await crypto.subtle.generateKey(
      'Ed25519',
      true,
      ['sign', 'verify'],
    );

    egressProxy = await startEgressProxyContainer({
      tokenPublicKey: await exportKeyAsBase64({
        key: publicKey,
        format: 'spki',
      }),
    });
    flociLambdaDriver = await switchToFlociLambdaDriver();

    await updateConfigVariable({
      input: { key: 'LOGIC_FUNCTION_EGRESS_PROXY_URL', value: egressProxy.url },
    });
    await updateConfigVariable({
      input: {
        key: 'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
        value: await exportKeyAsBase64({ key: privateKey, format: 'pkcs8' }),
      },
    });
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_LOGIC_FUNCTION_EGRESS_PROXY_ENABLED,
      value: true,
      expectToFail: false,
    });

    await publishDependencyLayerFixture({
      lambdaClient: flociLambdaDriver.lambdaClient,
      resourceNamespace: flociLambdaDriver.resourceNamespace,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    originalAllowedOutboundHosts = (
      await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
    ).allowedOutboundHosts;
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    for (const logicFunctionId of createdLogicFunctionIds) {
      await deleteLogicFunction({
        input: { id: logicFunctionId },
        expectToFail: false,
      }).catch(() => undefined);
    }

    await setCustomApplicationAllowedOutboundHosts(
      originalAllowedOutboundHosts ?? null,
    ).catch(() => undefined);
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_LOGIC_FUNCTION_EGRESS_PROXY_ENABLED,
      value: false,
      expectToFail: false,
    }).catch(() => undefined);

    for (const key of [
      'LOGIC_FUNCTION_EGRESS_PROXY_URL',
      'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
    ]) {
      await deleteConfigVariable({ input: { key } }).catch(() => undefined);
    }

    await waitForAllJobsToFinish();
    await flociLambdaDriver?.restore();
    await egressProxy?.stop();
  }, TEST_TIMEOUT_MS);

  it(
    'tunnels the declared host for fetch and self-made agents, refuses others, and logs each with its run',
    async () => {
      await setCustomApplicationAllowedOutboundHosts([DECLARED_HOST]);

      const { logicFunctionId, result } = await runOutboundRequests();

      expect(result.status).toBe(LogicFunctionExecutionStatus.SUCCESS);
      expect(result.data).toEqual({
        declaredHostThroughFetch: REACHED,
        declaredHostThroughSelfMadeAgent: REACHED,
        undeclaredHostThroughFetch: expect.not.stringMatching(/^status/),
      });

      const runLogEvents = () =>
        egressProxy.logEvents.filter(
          (logEvent) =>
            logEvent.logicFunctionId === logicFunctionId &&
            logEvent.workspaceId === SEED_APPLE_WORKSPACE_ID,
        );

      await waitForLogEvents(
        () =>
          runLogEvents().filter(({ event }) => event === 'opened').length >=
            2 && runLogEvents().some(({ event }) => event === 'refused'),
      );

      expect(
        runLogEvents().filter(
          ({ event, host }) => event === 'opened' && host === DECLARED_HOST,
        ),
      ).toHaveLength(2);
      expect(runLogEvents()).toContainEqual(
        expect.objectContaining({
          event: 'refused',
          reason: 'host-not-allowed',
          target: `${UNDECLARED_HOST}:443`,
        }),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'leaves functions of apps that declare no hosts out of the proxy',
    async () => {
      await setCustomApplicationAllowedOutboundHosts(null);

      const { logicFunctionId, result } = await runOutboundRequests();

      expect(result.status).toBe(LogicFunctionExecutionStatus.SUCCESS);
      expect(result.data).toEqual({
        declaredHostThroughFetch: REACHED,
        declaredHostThroughSelfMadeAgent: REACHED,
        undeclaredHostThroughFetch: REACHED,
      });
      expect(
        egressProxy.logEvents.filter(
          (logEvent) => logEvent.logicFunctionId === logicFunctionId,
        ),
      ).toEqual([]);
    },
    TEST_TIMEOUT_MS,
  );
});
