import { randomUUID } from 'crypto';

import { OUTBOUND_REQUESTS_LOGIC_FUNCTION_SOURCE } from 'test/integration/logic-function-lambda/constants/outbound-requests-logic-function-source.constant';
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
  getDockerHostAddress,
  startEgressProxyProcess,
} from 'test/integration/utils/start-egress-proxy-process.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { type LogicFunctionExecutionResultDTO } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const EGRESS_PROXY_CONFIG_VARIABLE_NAMES = [
  'LOGIC_FUNCTION_EGRESS_PROXY_URL',
  'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
];
const LOG_EVENT_POLL_ATTEMPTS = 50;
const LOG_EVENT_POLL_INTERVAL_MS = 200;

export type OutboundRequest = {
  url: string;
  client:
    | 'fetch'
    | 'uncaught-fetch'
    | 'default-agent'
    | 'self-made-agent'
    | 'kept-alive-agent';
};

export type LambdaEgressProxy = {
  logicFunctionId: string;
  internalServerUrl: string;
  setDeclaredHosts: (allowedOutboundHosts: string[] | null) => Promise<void>;
  setEgressProxyFlag: (value: boolean) => Promise<void>;
  runOutboundRequests: (
    requests: OutboundRequest[],
    options?: { isEgressProxyEnvReported?: boolean },
  ) => Promise<{
    result: LogicFunctionExecutionResultDTO;
    readRunLogEvents: (
      isComplete: (logEvents: EgressProxyLogEvent[]) => boolean,
    ) => Promise<EgressProxyLogEvent[]>;
  }>;
  teardown: () => Promise<void>;
};

const exportKeyAsBase64 = async ({
  key,
  format,
}: {
  key: CryptoKey;
  format: 'pkcs8' | 'spki';
}) =>
  Buffer.from(await crypto.subtle.exportKey(format, key)).toString('base64');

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

const setEgressProxyFlag = async (value: boolean) => {
  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_LOGIC_FUNCTION_EGRESS_PROXY_ENABLED,
    value,
    expectToFail: false,
  });
};

export const setupLambdaEgressProxy = async (): Promise<LambdaEgressProxy> => {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    'Ed25519',
    true,
    ['sign', 'verify'],
  );
  // Functions run in containers, so they reach this server at the Docker host's address, a private one on Linux.
  const internalServerHost = `${await getDockerHostAddress()}:${APP_PORT}`;
  const egressProxy = await startEgressProxyProcess({
    tokenPublicKey: await exportKeyAsBase64({ key: publicKey, format: 'spki' }),
    internalTargets: [internalServerHost],
  });
  const flociLambdaDriver = await switchToFlociLambdaDriver();

  await updateConfigVariable({
    input: { key: 'LOGIC_FUNCTION_EGRESS_PROXY_URL', value: egressProxy.url },
  });
  await updateConfigVariable({
    input: {
      key: 'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
      value: await exportKeyAsBase64({ key: privateKey, format: 'pkcs8' }),
    },
  });
  await setEgressProxyFlag(true);
  await publishDependencyLayerFixture({
    lambdaClient: flociLambdaDriver.lambdaClient,
    resourceNamespace: flociLambdaDriver.resourceNamespace,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
  });

  const originalAllowedOutboundHosts = (
    await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
  ).allowedOutboundHosts;

  const { data: created } = await createOneLogicFunction({
    input: { name: `Egress proxy ${randomUUID()}` },
    expectToFail: false,
  });
  const logicFunctionId: string = created.createOneLogicFunction.id;

  await updateLogicFunctionSource({
    input: {
      id: logicFunctionId,
      update: { sourceHandlerCode: OUTBOUND_REQUESTS_LOGIC_FUNCTION_SOURCE },
    },
    expectToFail: false,
  });

  const runOutboundRequests: LambdaEgressProxy['runOutboundRequests'] = async (
    requests,
    options,
  ) => {
    const firstRunLogEventIndex = egressProxy.logEvents.length;
    const { data } = await executeLogicFunction({
      input: { id: logicFunctionId, payload: { requests, ...options } },
      expectToFail: false,
    });

    const getRunLogEvents = () =>
      egressProxy.logEvents
        .slice(firstRunLogEventIndex)
        .filter((logEvent) => logEvent.logicFunctionId === logicFunctionId);

    const readRunLogEvents = async (
      isComplete: (logEvents: EgressProxyLogEvent[]) => boolean,
    ) => {
      for (let attempt = 0; attempt < LOG_EVENT_POLL_ATTEMPTS; attempt++) {
        if (isComplete(getRunLogEvents())) {
          break;
        }

        await new Promise((resolve) =>
          setTimeout(resolve, LOG_EVENT_POLL_INTERVAL_MS),
        );
      }

      return getRunLogEvents();
    };

    return { result: data.executeOneLogicFunction, readRunLogEvents };
  };

  return {
    logicFunctionId,
    internalServerUrl: `http://${internalServerHost}`,
    setDeclaredHosts: setCustomApplicationAllowedOutboundHosts,
    setEgressProxyFlag,
    runOutboundRequests,
    teardown: async () => {
      await deleteLogicFunction({
        input: { id: logicFunctionId },
        expectToFail: false,
      }).catch(() => undefined);
      await setCustomApplicationAllowedOutboundHosts(
        originalAllowedOutboundHosts ?? null,
      ).catch(() => undefined);
      await setEgressProxyFlag(false).catch(() => undefined);

      for (const key of EGRESS_PROXY_CONFIG_VARIABLE_NAMES) {
        await deleteConfigVariable({ input: { key } }).catch(() => undefined);
      }

      await waitForAllJobsToFinish();
      await flociLambdaDriver.restore();
      await egressProxy.stop();
    },
  };
};
