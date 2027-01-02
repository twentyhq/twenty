/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatRelatedRecordPathMaps } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_RELATED_RECORD_PATH_ROWS_REQUIREMENT = {
  relatedRecordPath: true,
  application: ['id', 'universalIdentifier'],
  objectMetadata: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatRelatedRecordPathMaps', { packingPonderation: 1 })
export class WorkspaceFlatRelatedRecordPathMapCacheService extends MetadataFlatEntityMapsCacheProvider<'relatedRecordPath'> {
  override readonly rowsRequirement = FLAT_RELATED_RECORD_PATH_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_RELATED_RECORD_PATH_ROWS_REQUIREMENT
  >): FlatRelatedRecordPathMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'relatedRecordPath',
      rows,
    });
  }
}
