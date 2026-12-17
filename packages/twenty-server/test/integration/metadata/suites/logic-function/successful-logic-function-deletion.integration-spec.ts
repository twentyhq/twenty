import { join } from 'path';

import { getWorkspaceCustomFlatApplication } from 'test/integration/logic-function-lambda/utils/get-workspace-custom-flat-application.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { DEFAULT_BUILT_HANDLER_PATH } from 'src/engine/metadata-modules/logic-function/constants/handler.contant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Logic function deletion', () => {
  it('deletes the built file of a logic function created from source', async () => {
    const { data } = await createOneLogicFunction({
      input: { name: 'Test Built File Deletion' },
      expectToFail: false,
    });

    const logicFunctionId = data.createOneLogicFunction.id;

    const builtFile = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationUniversalIdentifier: (
        await getWorkspaceCustomFlatApplication(SEED_APPLE_WORKSPACE_ID)
      ).universalIdentifier,
      builtHandlerPath: join(logicFunctionId, DEFAULT_BUILT_HANDLER_PATH),
    };

    const logicFunctionResourceService =
      getAppProviderByClassName<LogicFunctionResourceService>(
        'LogicFunctionResourceService',
      );

    expect(await logicFunctionResourceService.builtFileExists(builtFile)).toBe(
      true,
    );

    await deleteLogicFunction({
      input: { id: logicFunctionId },
      expectToFail: false,
    });

    await waitForAllJobsToFinish();

    expect(await logicFunctionResourceService.builtFileExists(builtFile)).toBe(
      false,
    );
  });
});
