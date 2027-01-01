import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatApplicationVariableMaps } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_APPLICATION_VARIABLE_ROWS_REQUIREMENT = {
  applicationVariable: true,
  application: ['id', 'universalIdentifier', 'deletedAt'],
} as const;

@Injectable()
@WorkspaceCache('flatApplicationVariableMaps', { packingPonderation: 1 })
export class WorkspaceFlatApplicationVariableMapCacheService extends MetadataFlatEntityMapsCacheProvider<'applicationVariable'> {
  override readonly rowsRequirement =
    FLAT_APPLICATION_VARIABLE_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_APPLICATION_VARIABLE_ROWS_REQUIREMENT
  >): FlatApplicationVariableMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'applicationVariable',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
