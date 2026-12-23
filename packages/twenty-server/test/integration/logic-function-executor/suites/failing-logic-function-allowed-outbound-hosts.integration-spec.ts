import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { findLogicFunctionId } from 'test/integration/server-route-trigger/utils/find-logic-function-id.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  type LogicFunctionManifest,
  type Manifest,
} from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

const APP_UNIVERSAL_IDENTIFIER = 'd4a1b2c3-0008-4000-a000-000000000008';
const ROLE_UNIVERSAL_IDENTIFIER = 'd4a1b2c3-0009-4000-a000-000000000009';
const LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  'd4a1b2c3-0010-4000-a000-000000000010';

const BUILT_HANDLER_CODE = `export const main = async ({ url }) => {
  await fetch(url);

  return { outcome: 'reached' };
};
`;

const logicFunctionManifest: LogicFunctionManifest = {
  universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'refused-outbound-host-function',
  handlerName: 'main',
  sourceHandlerPath: 'src/refused-outbound-host-function.ts',
  builtHandlerPath: 'dist/refused-outbound-host-function.mjs',
  builtHandlerChecksum: 'checksum-refused-outbound-host-function',
};

type TestContext = {
  allowedOutboundHosts: string[];
  url: string;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'a host the app does not declare',
    context: {
      allowedOutboundHosts: ['api.example.com'],
      url: 'https://undeclared.example.com/',
    },
  },
  {
    title: 'any other host when the app declares an empty list',
    context: {
      allowedOutboundHosts: [],
      url: 'https://api.example.com/',
    },
  },
];

const buildManifest = (allowedOutboundHosts: string[]): Manifest => {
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

describe('Logic function runs report why the outbound host guard refused a fetch (integration)', () => {
  let logicFunctionExecutorService: LogicFunctionExecutorService;

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      name: 'Refused Outbound Host Execution App',
      description: 'App for testing how refused outbound hosts are reported',
      sourcePath: 'refused-outbound-host-execution-test-app',
    });

    jest.useRealTimers();

    await uploadApplicationFile({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      fileFolder: 'BuiltLogicFunction',
      filePath: logicFunctionManifest.builtHandlerPath,
      fileBuffer: Buffer.from(BUILT_HANDLER_CODE),
      filename: 'refused-outbound-host-function.mjs',
      contentType: 'application/javascript',
      expectToFail: false,
    });

    logicFunctionExecutorService =
      getAppProviderByClassName<LogicFunctionExecutorService>(
        'LogicFunctionExecutorService',
      );
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });
  }, 60000);

  it.each(eachTestingContextFilter(testCases))(
    'reports the refused host for $title',
    async ({ context }) => {
      await syncApplication({
        manifest: buildManifest(context.allowedOutboundHosts),
        expectToFail: false,
      });

      const logicFunctionId = await findLogicFunctionId({
        universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });

      const result = await logicFunctionExecutorService.execute({
        logicFunctionId,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        payload: { url: context.url },
        authContext: buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
      });

      expect(result.status).toBe(LogicFunctionExecutionStatus.ERROR);
      expect({
        errorType: result.error?.errorType,
        errorMessage: result.error?.errorMessage,
      }).toMatchSnapshot();
    },
    60000,
  );
});
