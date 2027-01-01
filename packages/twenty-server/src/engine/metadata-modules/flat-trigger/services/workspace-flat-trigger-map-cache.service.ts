import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';
import { fromTriggerEntityToFlatTrigger } from 'src/engine/metadata-modules/flat-trigger/utils/from-trigger-entity-to-flat-trigger.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_TRIGGER_ROWS_REQUIREMENT = {
  trigger: true,
  application: ['id', 'universalIdentifier'],
  logicFunction: ['id', 'universalIdentifier'],
  agent: ['id', 'universalIdentifier'],
  workflow: ['id', 'universalIdentifier'],
  objectMetadata: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatTriggerMaps', { packingPonderation: 1 })
export class WorkspaceFlatTriggerMapCacheService extends MetadataFlatEntityMapsCacheProvider<'trigger'> {
  override readonly rowsRequirement = FLAT_TRIGGER_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_TRIGGER_ROWS_REQUIREMENT
  >): FlatTriggerMaps {
    const {
      trigger: triggers,
      application: applications,
      logicFunction: logicFunctions,
      agent: agents,
      workflow: workflows,
      objectMetadata: objectMetadatas,
      fieldMetadata: fieldMetadatas,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const logicFunctionIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(logicFunctions);
    const agentIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(agents);
    const workflowIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(workflows);
    const objectMetadataUniversalIdentifierById = Object.fromEntries(
      createIdToUniversalIdentifierMap(objectMetadatas),
    );
    const fieldMetadataUniversalIdentifierById = Object.fromEntries(
      createIdToUniversalIdentifierMap(fieldMetadatas),
    );

    const flatTriggerMaps = createEmptyFlatEntityMaps();

    for (const triggerEntity of triggers) {
      const flatTrigger = fromTriggerEntityToFlatTrigger({
        entity: triggerEntity,
        applicationIdToUniversalIdentifierMap,
        logicFunctionIdToUniversalIdentifierMap,
        agentIdToUniversalIdentifierMap,
        workflowIdToUniversalIdentifierMap,
        objectMetadataUniversalIdentifierById,
        fieldMetadataUniversalIdentifierById,
      });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatTrigger,
        flatEntityMapsToMutate: flatTriggerMaps,
      });
    }

    return flatTriggerMaps;
  }
}
