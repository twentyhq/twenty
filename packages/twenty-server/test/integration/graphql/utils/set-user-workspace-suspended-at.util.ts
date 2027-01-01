import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export const setUserWorkspaceSuspendedAt = async ({
  userWorkspaceId,
  suspendedAt,
}: {
  userWorkspaceId: string;
  suspendedAt: Date | null;
}) => {
  const userWorkspaceRepository =
    getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity);

  await userWorkspaceRepository.update(userWorkspaceId, { suspendedAt });

  const { workspaceId } = await userWorkspaceRepository.findOneByOrFail({
    id: userWorkspaceId,
  });

  await getAppProviderByClassName<CoreEntityCacheService>(
    'CoreEntityCacheService',
  ).invalidate('userWorkspaceEntity', userWorkspaceId);
  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(workspaceId, ['flatWorkspaceMemberMaps']);
};
