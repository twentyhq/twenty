import { Injectable } from '@nestjs/common';

import { In, IsNull } from 'typeorm';

import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { WorkspaceMemberRecordCache } from 'src/engine/core-modules/user/services/workspace-member-record-cache';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';
import { buildFlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/utils/build-flat-workspace-member-maps.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';
import { WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

const USER_WORKSPACE_ROWS_REQUIREMENT = {
  userWorkspace: {
    columns: ['id', 'userId'],
    where: { deletedAt: IsNull() },
  },
} as const satisfies WorkspaceCacheRowsRequirement;

@Injectable()
@WorkspaceCache('flatWorkspaceMemberMaps', {
  localDataOnly: true,
  packingPonderation: 1,
})
export class WorkspaceFlatWorkspaceMemberMapCacheService extends WorkspaceCacheProvider<
  WorkspaceCacheDataMap['flatWorkspaceMemberMaps']
> {
  override readonly rowsRequirement = USER_WORKSPACE_ROWS_REQUIREMENT;

  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly storage: CacheStorageService,
  ) {
    super();
  }

  async computeForCache({
    workspaceId,
    rows,
  }: WorkspaceCacheProviderContext<typeof USER_WORKSPACE_ROWS_REQUIREMENT>) {
    const findMembers = (ids?: string[]) =>
      this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
              'workspaceMember',
            )
            .find({
              withDeleted: true,
              ...(ids
                ? { where: { id: In(ids) } }
                : { select: { id: true, userId: true, deletedAt: true } }),
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const identities = buildFlatWorkspaceMemberMaps({
      workspaceMembers: await findMembers(),
      userWorkspaces: rows.userWorkspace,
    });

    return {
      ...identities,
      records: new WorkspaceMemberRecordCache(
        workspaceId,
        this.storage,
        findMembers,
        identities.byId,
      ),
    };
  }
}
