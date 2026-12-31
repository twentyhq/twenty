import { Injectable } from '@nestjs/common';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { fromRolePermissionFlagEntityToFlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/utils/from-role-permission-flag-entity-to-flat-role-permission-flag.util';
import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_ROLE_PERMISSION_FLAG_ROWS_REQUIREMENT = {
  rolePermissionFlag: true,
  application: ['id', 'universalIdentifier'],
  role: ['id', 'universalIdentifier'],
  permissionFlag: ['id', 'universalIdentifier'],
  workflow: ['id', 'universalIdentifier'],
  agentChatChannel: ['id', 'universalIdentifier'],
  agent: ['id', 'universalIdentifier'],
  view: ['id', 'universalIdentifier'],
  pageLayout: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatRolePermissionFlagMaps', { packingPonderation: 1 })
export class WorkspaceFlatRolePermissionFlagMapCacheService extends MetadataFlatEntityMapsCacheProvider<'rolePermissionFlag'> {
  override readonly rowsRequirement =
    FLAT_ROLE_PERMISSION_FLAG_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_ROLE_PERMISSION_FLAG_ROWS_REQUIREMENT
  >): FlatRolePermissionFlagMaps {
    const {
      rolePermissionFlag: rolePermissionFlags,
      application: applications,
      role: roles,
      permissionFlag: permissionFlags,
      workflow: workflows,
      agentChatChannel: inboxChannels,
      agent: agents,
      view: views,
      pageLayout: pageLayouts,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const roleIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(roles);
    const permissionFlagIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(permissionFlags);
    const workflowIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(workflows);
    const agentChatChannelIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(inboxChannels);
    const agentIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(agents);
    const viewIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(views);
    const pageLayoutIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(pageLayouts);

    const flatRolePermissionFlagMaps = createEmptyFlatEntityMaps();

    for (const rolePermissionFlagEntity of rolePermissionFlags) {
      const flatRolePermissionFlag =
        fromRolePermissionFlagEntityToFlatRolePermissionFlag({
          entity: rolePermissionFlagEntity,
          applicationIdToUniversalIdentifierMap,
          permissionFlagIdToUniversalIdentifierMap,
          roleIdToUniversalIdentifierMap,
          workflowIdToUniversalIdentifierMap,
          agentChatChannelIdToUniversalIdentifierMap,
          agentIdToUniversalIdentifierMap,
          viewIdToUniversalIdentifierMap,
          pageLayoutIdToUniversalIdentifierMap,
        });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatRolePermissionFlag,
        flatEntityMapsToMutate: flatRolePermissionFlagMaps,
      });
    }

    return flatRolePermissionFlagMaps;
  }
}
