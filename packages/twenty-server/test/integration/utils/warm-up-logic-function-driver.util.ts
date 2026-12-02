import { type INestApplication } from '@nestjs/common';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { buildWorkflowCodeStepFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-workflow-code-step-flat-logic-function.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { CodeStepRunnerService } from 'src/modules/workflow/workflow-executor/workflow-actions/code/services/code-step-runner.service';

// The first execution downloads the dependency layer from the npm registry.
// A stalled download outlasts a test's wait, so it runs before any test starts.
export const warmUpLogicFunctionDriver = async (
  app: INestApplication,
): Promise<void> => {
  const { workspaceCustomFlatApplication: flatApplication } = await app
    .get(ApplicationService)
    .findWorkspaceTwentyStandardAndCustomApplicationOrThrow({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

  const builtHandlerPath = await app.get(CodeStepRunnerService).getOrBuild({
    flatApplication,
    code: 'export const main = async () => ({});',
  });

  await app
    .get(LogicFunctionDriverFactory)
    .getCurrentDriver()
    .execute({
      flatLogicFunction: buildWorkflowCodeStepFlatLogicFunction({
        flatApplication,
        builtHandlerPath,
      }),
      flatApplication,
      payload: {},
      context: {
        retryCount: 0,
        maxRetries: 0,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId: null,
        workspaceMemberId: null,
      },
    });
};
