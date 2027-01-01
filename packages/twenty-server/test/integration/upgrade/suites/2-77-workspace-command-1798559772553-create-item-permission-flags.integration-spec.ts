import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { In } from 'typeorm';

import { type CreateItemPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798559772553-create-item-permission-flags.command';
import { PermissionFlagEntity } from 'src/engine/metadata-modules/permission-flag/permission-flag.entity';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const ITEM_PERMISSION_FLAG_KEYS = Object.values(ItemPermissionFlag);

const ITEM_PERMISSION_FLAGS_WHERE = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  key: In(ITEM_PERMISSION_FLAG_KEYS),
};

describe('2-77 workspace command - create item permission flags (integration)', () => {
  it('creates the flags an existing workspace lacks, once', async () => {
    const command = getAppProviderByClassName<CreateItemPermissionFlagsCommand>(
      'CreateItemPermissionFlagsCommand',
    );
    const permissionFlagRepository =
      getCoreRepository<PermissionFlagEntity>(PermissionFlagEntity);

    await permissionFlagRepository.delete(ITEM_PERMISSION_FLAGS_WHERE);
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatPermissionFlagMaps',
      'flatRolePermissionFlagMaps',
    ]);

    for (let runIndex = 0; runIndex < 2; runIndex++) {
      await command.runOnWorkspace({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        options: {},
        index: 0,
        total: 1,
      });
    }

    const permissionFlags = await permissionFlagRepository.find({
      where: ITEM_PERMISSION_FLAGS_WHERE,
    });

    expect(permissionFlags.map(({ key }) => key).sort()).toEqual(
      [...ITEM_PERMISSION_FLAG_KEYS].sort(),
    );
  });
});
