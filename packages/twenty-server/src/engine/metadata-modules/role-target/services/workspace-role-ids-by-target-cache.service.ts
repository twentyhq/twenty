import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceDerivedCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-derived-cache-provider.service';

import { ROLE_TARGET_TARGET_ID_PROPERTIES } from 'src/engine/metadata-modules/flat-role-target/constants/role-target-target-id-properties.constant';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { WorkspaceDerivedCache } from 'src/engine/workspace-cache/decorators/workspace-derived-cache.decorator';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

@Injectable()
@WorkspaceDerivedCache('roleIdsByTarget')
export class WorkspaceRoleIdsByTargetCacheService extends WorkspaceDerivedCacheProvider<
  'roleIdsByTarget',
  'flatRoleTargetMaps'
> {
  readonly sourceKeyName = 'flatRoleTargetMaps';

  protected computeFromSource(
    flatRoleTargetMaps: WorkspaceCacheDataMap['flatRoleTargetMaps'],
  ): RoleIdsByTarget {
    const roleIdsByTarget = createEmptyRoleIdsByTarget();

    for (const flatRoleTarget of Object.values(
      flatRoleTargetMaps.byUniversalIdentifier,
    ).filter(isDefined)) {
      for (const targetIdProperty of ROLE_TARGET_TARGET_ID_PROPERTIES) {
        const targetId = flatRoleTarget[targetIdProperty];

        if (isDefined(targetId)) {
          (roleIdsByTarget[targetIdProperty][targetId] ??= []).push(
            flatRoleTarget.roleId,
          );
        }
      }
    }

    return roleIdsByTarget;
  }
}
