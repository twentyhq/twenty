import { type Manifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromResolvableTriggerManifestToUniversalFlatTrigger } from 'src/engine/core-modules/application/application-manifest/converters/from-resolvable-trigger-manifest-to-universal-flat-trigger.util';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { buildDatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-database-event-trigger-manifest-lookup.util';
import { listResolvableTriggerManifests } from 'src/engine/core-modules/application/application-manifest/utils/list-resolvable-trigger-manifests.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { fromUniversalTriggerSettingsToTriggerSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/trigger/services/utils/from-universal-trigger-settings-to-trigger-settings.util';

const NOW = '2026-12-01T00:00:00.000Z';

// The trigger rows a sync of the manifest would store
export const buildFlatTriggerMaps = ({
  manifest,
  applicationUniversalIdentifier,
  allFlatEntityMaps = createEmptyAllFlatEntityMaps(),
  declaredEventUniversalIdentifiers = new Set(),
}: {
  manifest: Partial<Pick<Manifest, 'logicFunctions' | 'agents'>>;
  applicationUniversalIdentifier: string;
  allFlatEntityMaps?: AllFlatEntityMaps;
  declaredEventUniversalIdentifiers?: ReadonlySet<string>;
}): AllFlatEntityMaps['flatTriggerMaps'] =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: listResolvableTriggerManifests({
      manifest,
      applicationUniversalIdentifier,
      existingFlatTriggerMaps: allFlatEntityMaps.flatTriggerMaps,
    })
      .map((triggerManifest) =>
        fromResolvableTriggerManifestToUniversalFlatTrigger({
          triggerManifest,
          applicationUniversalIdentifier,
          now: NOW,
          lookup: buildDatabaseEventTriggerManifestLookup({
            manifestFlatEntityMaps: createEmptyAllFlatEntityMaps(),
            existingFlatEntityMaps: allFlatEntityMaps,
          }),
          declaredEventUniversalIdentifiers,
        }),
      )
      .filter(isDefined)
      .map((universalFlatTrigger): FlatTrigger => ({
        ...universalFlatTrigger,
        id: `${universalFlatTrigger.universalIdentifier}-id`,
        workspaceId: 'workspace-id',
        applicationId: 'application-id',
        logicFunctionId: null,
        agentId: null,
        workflowId: null,
        settings: fromUniversalTriggerSettingsToTriggerSettings({
          universalSettings: universalFlatTrigger.universalSettings,
          ...allFlatEntityMaps,
        }),
      })),
    flatEntityMaps: createEmptyAllFlatEntityMaps().flatTriggerMaps,
  });
