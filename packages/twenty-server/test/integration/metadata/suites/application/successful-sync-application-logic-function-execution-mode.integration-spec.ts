import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { updateLogicFunctionSource } from 'test/integration/metadata/suites/logic-function/utils/update-logic-function-source.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { type LogicFunctionManifest } from 'twenty-shared/application';

import {
  LogicFunctionEntity,
  LogicFunctionExecutionMode,
} from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = 'd4a1b2c3-0021-4000-a000-000000000021';
const TEST_ROLE_ID = 'd4a1b2c3-0022-4000-a000-000000000022';
const APP_FUNCTION_ID = 'd4a1b2c3-0023-4000-a000-000000000023';
const CUSTOM_APP_FUNCTION_ID = 'd4a1b2c3-0024-4000-a000-000000000024';

const buildLogicFunctionManifest = (
  universalIdentifier: string,
): LogicFunctionManifest => ({
  universalIdentifier,
  name: 'execution-mode-function',
  handlerName: 'main',
  sourceHandlerPath: 'src/execution-mode-function.ts',
  builtHandlerPath: 'dist/execution-mode-function.mjs',
  builtHandlerChecksum: 'execution-mode-checksum',
});

const findLogicFunction = (universalIdentifier: string) =>
  getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity).findOneByOrFail({
    universalIdentifier,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
  });

describe('Sync application with a logic function execution mode', () => {
  describe('on an application', () => {
    const syncWithMode = (logicFunctionExecutionMode?: 'LIVE' | 'PREBUILT') =>
      syncApplication({
        manifest: buildBaseManifest({
          appId: TEST_APP_ID,
          roleId: TEST_ROLE_ID,
          overrides: {
            logicFunctions: [buildLogicFunctionManifest(APP_FUNCTION_ID)],
          },
        }),
        logicFunctionExecutionMode,
        expectToFail: false,
      });

    beforeAll(async () => {
      await setupApplicationForSync({
        applicationUniversalIdentifier: TEST_APP_ID,
        name: 'Execution Mode App',
        description: 'App for testing the logic function execution mode',
        sourcePath: 'test-logic-function-execution-mode',
      });
    }, 60000);

    afterAll(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: TEST_APP_ID,
      });
    });

    it('moves its functions to the requested mode and keeps it otherwise', async () => {
      const modes: LogicFunctionExecutionMode[] = [];

      for (const mode of [undefined, 'PREBUILT', undefined, 'LIVE'] as const) {
        await syncWithMode(mode);
        modes.push((await findLogicFunction(APP_FUNCTION_ID)).executionMode);
      }

      expect(modes).toEqual([
        LogicFunctionExecutionMode.LIVE,
        LogicFunctionExecutionMode.PREBUILT,
        LogicFunctionExecutionMode.PREBUILT,
        LogicFunctionExecutionMode.LIVE,
      ]);
    }, 60000);
  });

  describe('on the workspace Custom application', () => {
    let createdInWorkspaceId: string;

    beforeAll(async () => {
      const { data } = await createOneLogicFunction({
        input: { name: 'Created in the workspace' },
        expectToFail: false,
      });

      createdInWorkspaceId = data.createOneLogicFunction.id;
    });

    afterAll(async () => {
      const { id } = await findLogicFunction(CUSTOM_APP_FUNCTION_ID);

      for (const logicFunctionId of [createdInWorkspaceId, id]) {
        await deleteLogicFunction({
          input: { id: logicFunctionId },
          expectToFail: false,
        });
      }
    });

    it('holds functions in both modes and moves an edited one to LIVE', async () => {
      const customApplicationUniversalIdentifier =
        await findWorkspaceCustomApplicationUniversalIdentifier(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        );
      const { data } = await exportApplication({
        universalIdentifier: customApplicationUniversalIdentifier,
        expectToFail: false,
      });
      const { manifest } = data.exportApplication;

      await syncApplication({
        manifest: {
          ...manifest,
          logicFunctions: [buildLogicFunctionManifest(CUSTOM_APP_FUNCTION_ID)],
        },
        logicFunctionExecutionMode: 'PREBUILT',
        expectToFail: false,
      });

      const appliedLogicFunction = await findLogicFunction(
        CUSTOM_APP_FUNCTION_ID,
      );

      expect(appliedLogicFunction.executionMode).toBe(
        LogicFunctionExecutionMode.PREBUILT,
      );
      expect(
        await getCoreRepository<LogicFunctionEntity>(
          LogicFunctionEntity,
        ).findOneByOrFail({ id: createdInWorkspaceId }),
      ).toMatchObject({ executionMode: LogicFunctionExecutionMode.LIVE });

      await updateLogicFunctionSource({
        input: {
          id: appliedLogicFunction.id,
          update: {
            sourceHandlerCode:
              'export const main = async () => ({ ok: true });',
          },
        },
        expectToFail: false,
      });

      expect(await findLogicFunction(CUSTOM_APP_FUNCTION_ID)).toMatchObject({
        executionMode: LogicFunctionExecutionMode.LIVE,
        isBuildUpToDate: false,
      });
    }, 60000);
  });
});
