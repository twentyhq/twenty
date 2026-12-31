import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceDerivedCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-derived-cache-provider.service';

import { type SharedItemUniversalIdentifiersByRoleId } from 'src/engine/metadata-modules/flat-role-permission-flag/types/shared-item-universal-identifiers-by-role-id.type';
import { getRolePermissionFlagItemUniversalIdentifier } from 'src/engine/metadata-modules/role-permission-flag/utils/get-role-permission-flag-item-universal-identifier.util';
import { WorkspaceDerivedCache } from 'src/engine/workspace-cache/decorators/workspace-derived-cache.decorator';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

@Injectable()
@WorkspaceDerivedCache('sharedItemUniversalIdentifiersByRoleId')
export class WorkspaceSharedItemUniversalIdentifiersByRoleIdCacheService extends WorkspaceDerivedCacheProvider<
  'sharedItemUniversalIdentifiersByRoleId',
  'flatRolePermissionFlagMaps'
> {
  readonly sourceKeyName = 'flatRolePermissionFlagMaps';

  protected computeFromSource(
    flatRolePermissionFlagMaps: WorkspaceCacheDataMap['flatRolePermissionFlagMaps'],
  ): SharedItemUniversalIdentifiersByRoleId {
    const sharedItemUniversalIdentifiersByRoleId: SharedItemUniversalIdentifiersByRoleId =
      {};

    for (const flatRolePermissionFlag of Object.values(
      flatRolePermissionFlagMaps.byUniversalIdentifier,
    ).filter(isDefined)) {
      const itemUniversalIdentifier =
        getRolePermissionFlagItemUniversalIdentifier(flatRolePermissionFlag);

      if (!isDefined(itemUniversalIdentifier)) {
        continue;
      }

      ((sharedItemUniversalIdentifiersByRoleId[
        flatRolePermissionFlag.roleId
      ] ??= {})[flatRolePermissionFlag.permissionFlagUniversalIdentifier] ??=
        []).push(itemUniversalIdentifier);
    }

    return sharedItemUniversalIdentifiersByRoleId;
  }
}
