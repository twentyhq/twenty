import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { findLogicFunctionId } from 'test/integration/server-route-trigger/utils/find-logic-function-id.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';
import {
  type LogicFunctionManifest,
  type Manifest,
} from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

const APP_UNIVERSAL_IDENTIFIER = 'd4a1b2c3-0005-4000-a000-000000000005';
const ROLE_UNIVERSAL_IDENTIFIER = 'd4a1b2c3-0006-4000-a000-000000000006';
const LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  'd4a1b2c3-0007-4000-a000-000000000007';

const BUILT_HANDLER_CODE = `export const main = async ({ urls }) => ({
  outcomes: await Promise.all(
    urls.map(async (url) => {
      try {
        await fetch(url, { method: 'POST', body: 'reached' });

        return 'reached';
      } catch (error) {
        return error?.cause?.code ?? error?.code ?? String(error);
      }
    }),
  ),
  allowedOutboundHosts: process.env.TWENTY_ALLOWED_OUTBOUND_HOSTS
    ? JSON.parse(process.env.TWENTY_ALLOWED_OUTBOUND_HOSTS)
    : null,
});
`;

const logicFunctionManifest: LogicFunctionManifest = {
  universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allowed-outbound-hosts-function',
  handlerName: 'main',
  sourceHandlerPath: 'src/allowed-outbound-hosts-function.ts',
  builtHandlerPath: 'dist/allowed-outbound-hosts-function.mjs',
  builtHandlerChecksum: 'checksum-allowed-outbound-hosts-function',
};

type TestContext = {
  allowedOutboundHosts: string[] | undefined;
  expectedUndeclaredHostOutcome: string;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'reaches any host when the app declares none',
    context: {
      allowedOutboundHosts: undefined,
      expectedUndeclaredHostOutcome: 'reached',
    },
  },
  {
    title: 'reaches only declared hosts and Twenty when the app declares some',
    context: {
      allowedOutboundHosts: ['api.example.com'],
      expectedUndeclaredHostOutcome: 'ERR_OUTBOUND_HOST_NOT_ALLOWED',
    },
  },
  {
    title: 'reaches only Twenty when the app declares an empty list',
    context: {
      allowedOutboundHosts: [],
      expectedUndeclaredHostOutcome: 'ERR_OUTBOUND_HOST_NOT_ALLOWED',
    },
  },
];

const buildManifest = (
  allowedOutboundHosts: string[] | undefined,
): Manifest => {
  const baseManifest = buildBaseManifest({
    appId: APP_UNIVERSAL_IDENTIFIER,
    roleId: ROLE_UNIVERSAL_IDENTIFIER,
    overrides: { logicFunctions: [logicFunctionManifest] },
  });

  return {
    ...baseManifest,
    application: { ...baseManifest.application, allowedOutboundHosts },
  };
};

describe('Logic function outbound traffic follows the app allowed hosts (integration)', () => {
  let logicFunctionExecutorService: LogicFunctionExecutorService;
  let markerServer: MarkerServer;
  let serverHostname: string;

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      name: 'Allowed Outbound Hosts Execution App',
      description: 'App for testing allowed outbound hosts at run time',
      sourcePath: 'allowed-outbound-hosts-execution-test-app',
    });

    jest.useRealTimers();

    markerServer = await startMarkerServer();

    await uploadApplicationFile({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      fileFolder: 'BuiltLogicFunction',
      filePath: logicFunctionManifest.builtHandlerPath,
      fileBuffer: Buffer.from(BUILT_HANDLER_CODE),
      filename: 'allowed-outbound-hosts-function.mjs',
      contentType: 'application/javascript',
      expectToFail: false,
    });

    logicFunctionExecutorService =
      getAppProviderByClassName<LogicFunctionExecutorService>(
        'LogicFunctionExecutorService',
      );

    serverHostname = new URL(
      getAppProviderByClassName<TwentyConfigService>('TwentyConfigService').get(
        'SERVER_URL',
      ),
    ).hostname;
  }, 60000);

  afterAll(async () => {
    await markerServer.close();

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });
  }, 60000);

  it.each(eachTestingContextFilter(testCases))(
    '$title',
    async ({ context }) => {
      await syncApplication({
        manifest: buildManifest(context.allowedOutboundHosts),
        expectToFail: false,
      });

      const logicFunctionId = await findLogicFunctionId({
        universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });

      const runId = uuidv4();
      const undeclaredHostUrl = markerServer.markerUrl(`undeclared-${runId}`);
      // The marker server listens on 127.0.0.1, which the server hostname also resolves to.
      const twentyHostUrl = markerServer
        .markerUrl(`twenty-${runId}`)
        .replace('127.0.0.1', serverHostname);

      const result = await logicFunctionExecutorService.execute({
        logicFunctionId,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        payload: { urls: [undeclaredHostUrl, twentyHostUrl] },
        authContext: buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
      });

      expect(result).toMatchObject({
        status: LogicFunctionExecutionStatus.SUCCESS,
        data: {
          outcomes: [context.expectedUndeclaredHostOutcome, 'reached'],
          allowedOutboundHosts: isDefined(context.allowedOutboundHosts)
            ? expect.arrayContaining([
                ...context.allowedOutboundHosts,
                serverHostname,
              ])
            : null,
        },
      });
      expect(markerServer.hasMarker(undeclaredHostUrl)).toBe(
        context.expectedUndeclaredHostOutcome === 'reached',
      );
      expect(markerServer.hasMarker(twentyHostUrl)).toBe(true);
    },
    60000,
  );
});
