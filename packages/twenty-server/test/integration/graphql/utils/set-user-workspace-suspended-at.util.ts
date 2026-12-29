import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';

export const setUserWorkspaceSuspendedAt = async ({
  userWorkspaceId,
  suspendedAt,
}: {
  userWorkspaceId: string;
  suspendedAt: Date | null;
}) => {
  await getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).update(
    userWorkspaceId,
    { suspendedAt },
  );

  await getAppProviderByClassName<CoreEntityCacheService>(
    'CoreEntityCacheService',
  ).invalidate('userWorkspaceEntity', userWorkspaceId);
};
