/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatValidationRuleMaps } from 'src/engine/metadata-modules/flat-validation-rule/types/flat-validation-rule-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_VALIDATION_RULE_ROWS_REQUIREMENT = {
  validationRule: true,
  application: ['id', 'universalIdentifier'],
  objectMetadata: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatValidationRuleMaps', { packingPonderation: 1 })
export class WorkspaceFlatValidationRuleMapCacheService extends MetadataFlatEntityMapsCacheProvider<'validationRule'> {
  override readonly rowsRequirement = FLAT_VALIDATION_RULE_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_VALIDATION_RULE_ROWS_REQUIREMENT
  >): FlatValidationRuleMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'validationRule',
      rows,
    });
  }
}
