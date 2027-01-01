import { Injectable } from '@nestjs/common';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { fromRoleApplicationEntityToFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-role-application-entity-to-flat-role-application.util';
import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_ROLE_APPLICATION_ROWS_REQUIREMENT = {
  roleApplication: true,
  application: ['id', 'universalIdentifier'],
  role: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatRoleApplicationMaps', { packingPonderation: 1 })
export class WorkspaceFlatRoleApplicationMapCacheService extends MetadataFlatEntityMapsCacheProvider<'roleApplication'> {
  override readonly rowsRequirement = FLAT_ROLE_APPLICATION_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_ROLE_APPLICATION_ROWS_REQUIREMENT
  >): FlatRoleApplicationMaps {
    const {
      roleApplication: roleApplications,
      application: applications,
      role: roles,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const roleIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(roles);

    const flatRoleApplicationMaps = createEmptyFlatEntityMaps();

    for (const roleApplicationEntity of roleApplications) {
      const flatRoleApplication =
        fromRoleApplicationEntityToFlatRoleApplication({
          entity: roleApplicationEntity,
          applicationIdToUniversalIdentifierMap,
          roleIdToUniversalIdentifierMap,
        });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatRoleApplication,
        flatEntityMapsToMutate: flatRoleApplicationMaps,
      });
    }

    return flatRoleApplicationMaps;
  }
}
