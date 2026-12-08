import { createCoreWorkflow } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export const createCoreWorkflowOwnedBy = async ({
  name,
  isPrivate,
  userWorkspaceId,
}: {
  name: string;
  isPrivate: boolean;
  userWorkspaceId: string;
}): Promise<string> => {
  const { coreWorkflowId } = await createCoreWorkflow({ name });

  await global.testDataSource.query(
    `UPDATE core."workflow" SET "createdByUserWorkspaceId" = $2, "isPrivate" = $3 WHERE id = $1`,
    [coreWorkflowId, userWorkspaceId, isPrivate],
  );

  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);

  return coreWorkflowId;
};
