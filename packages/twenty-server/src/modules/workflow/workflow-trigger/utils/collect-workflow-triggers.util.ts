import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type WorkflowAutomatedTriggerMaps } from 'src/engine/core-modules/workflow/types/workflow-automated-trigger-maps.type';
import {
  isCachedAppEventTrigger,
  isCachedCronTrigger,
  isCachedDatabaseEventTrigger,
} from 'src/engine/core-modules/workflow/utils/cached-workflow-automated-trigger.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';
import { resolveWorkflowDatabaseEventSettings } from 'src/modules/workflow/workflow-trigger/utils/resolve-workflow-database-event-settings.util';

// TODO(@FelixMalfait): workflows have no trigger rows yet, so theirs are read from the active versions
export const collectWorkflowTriggers = ({
  workflowAutomatedTriggerMaps,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  workflowAutomatedTriggerMaps: WorkflowAutomatedTriggerMaps;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): DispatchableTrigger<WorkflowTriggerTarget>[] => {
  const { idByNameSingular: objectIdByNameSingular } = buildObjectIdByNameMaps(
    flatObjectMetadataMaps,
  );

  return Object.values(workflowAutomatedTriggerMaps.byWorkflowId).flatMap<
    DispatchableTrigger<WorkflowTriggerTarget>
  >((cachedTrigger) => {
    const base = {
      universalIdentifier: cachedTrigger.workflowId,
      applicationId: cachedTrigger.applicationId,
      target: {
        type: 'WORKFLOW' as const,
        workflowId: cachedTrigger.workflowId,
        coreWorkflowVersionId: cachedTrigger.coreWorkflowVersionId,
      },
    };

    if (isCachedCronTrigger(cachedTrigger)) {
      return [
        { ...base, type: 'CRON' as const, settings: cachedTrigger.settings },
      ];
    }

    if (isCachedDatabaseEventTrigger(cachedTrigger)) {
      const settings = resolveWorkflowDatabaseEventSettings({
        settings: cachedTrigger.settings,
        objectIdByNameSingular,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      });

      return isDefined(settings)
        ? [
            {
              ...base,
              type: 'DATABASE_EVENT' as const,
              settings: { ...settings, filter: cachedTrigger.settings.filter },
            },
          ]
        : [];
    }

    if (isCachedAppEventTrigger(cachedTrigger)) {
      return [
        {
          ...base,
          type: 'APP_EVENT' as const,
          settings: cachedTrigger.settings,
        },
      ];
    }

    return [];
  });
};
