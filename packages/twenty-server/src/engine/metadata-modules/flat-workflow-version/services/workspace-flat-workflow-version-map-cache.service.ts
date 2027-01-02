import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatWorkflowVersionMaps } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_WORKFLOW_VERSION_ROWS_REQUIREMENT = {
  workflowVersion: true,
  application: ['id', 'universalIdentifier', 'deletedAt'],
  workflow: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatWorkflowVersionMaps', { packingPonderation: 1 })
export class WorkspaceFlatWorkflowVersionMapCacheService extends MetadataFlatEntityMapsCacheProvider<'workflowVersion'> {
  override readonly rowsRequirement = FLAT_WORKFLOW_VERSION_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_WORKFLOW_VERSION_ROWS_REQUIREMENT
  >): FlatWorkflowVersionMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'workflowVersion',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
