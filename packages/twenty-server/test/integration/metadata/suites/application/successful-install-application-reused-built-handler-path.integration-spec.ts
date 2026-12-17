import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const APP_UNIVERSAL_IDENTIFIER = '20202020-6b0e-4b1e-9d3a-000000033721';
const ROLE_UNIVERSAL_IDENTIFIER = '20202020-6b0e-4b1e-9d3a-000000033722';
const REMOVED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  '20202020-6b0e-4b1e-9d3a-000000033723';
const ADDED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  '20202020-6b0e-4b1e-9d3a-000000033724';
const BUILT_HANDLER_PATH = 'dist/handler.mjs';

jest.setTimeout(120000);

const uploadVersion = async ({
  version,
  logicFunctionUniversalIdentifier,
  builtCode,
}: {
  version: string;
  logicFunctionUniversalIdentifier: string;
  builtCode: string;
}) =>
  uploadAppTarball({
    tarballBuffer: await createAppTarball({
      'manifest.json': JSON.stringify(
        buildBaseManifest({
          appId: APP_UNIVERSAL_IDENTIFIER,
          roleId: ROLE_UNIVERSAL_IDENTIFIER,
          overrides: {
            logicFunctions: [
              {
                universalIdentifier: logicFunctionUniversalIdentifier,
                name: 'Handler',
                handlerName: 'handler',
                sourceHandlerPath: 'src/handler.ts',
                builtHandlerPath: BUILT_HANDLER_PATH,
                builtHandlerChecksum: `checksum-${version}`,
              },
            ],
          },
        }),
      ),
      'package.json': JSON.stringify({
        name: 'test-reused-built-handler-path',
        version,
      }),
      [BUILT_HANDLER_PATH]: builtCode,
    }),
    universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
  });

describe('Install application replacing a logic function at the same built handler path', () => {
  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });

    jest.useFakeTimers();
  });

  it('keeps the built file of the logic function that replaced the removed one', async () => {
    await uploadVersion({
      version: '1.0.0',
      logicFunctionUniversalIdentifier:
        REMOVED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      builtCode: 'export const handler = () => "removed";',
    });
    await installApplication({
      input: { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
    });

    await uploadVersion({
      version: '1.0.1',
      logicFunctionUniversalIdentifier:
        ADDED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      builtCode: 'export const handler = () => "added";',
    });
    await installApplication({
      input: { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
    });

    await waitForAllJobsToFinish();

    const builtCode =
      await getAppProviderByClassName<LogicFunctionResourceService>(
        'LogicFunctionResourceService',
      ).getBuiltCode({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        builtHandlerPath: BUILT_HANDLER_PATH,
      });

    expect(builtCode).toBe('export const handler = () => "added";');
  });
});
