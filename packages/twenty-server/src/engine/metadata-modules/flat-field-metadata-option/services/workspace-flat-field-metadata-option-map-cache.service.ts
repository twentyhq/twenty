import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_FIELD_METADATA_OPTION_ROWS_REQUIREMENT = {
  fieldMetadataOption: true,
  application: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatFieldMetadataOptionMaps', { packingPonderation: 1 })
export class WorkspaceFlatFieldMetadataOptionMapCacheService extends MetadataFlatEntityMapsCacheProvider<'fieldMetadataOption'> {
  override readonly rowsRequirement =
    FLAT_FIELD_METADATA_OPTION_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_FIELD_METADATA_OPTION_ROWS_REQUIREMENT
  >): FlatFieldMetadataOptionMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'fieldMetadataOption',
      rows,
    });
  }
}
