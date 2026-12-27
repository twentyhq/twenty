import {
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerSettings,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { toDatabaseEventTriggerManifestField } from 'src/engine/core-modules/application/application-manifest/utils/to-database-event-trigger-manifest-field.util';
import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type WorkflowAutomatedTriggerMaps } from 'src/engine/core-modules/workflow/types/workflow-automated-trigger-maps.type';
import {
  isCachedAppEventTrigger,
  isCachedCronTrigger,
  isCachedDatabaseEventTrigger,
} from 'src/engine/core-modules/workflow/utils/cached-workflow-automated-trigger.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';

const WILDCARD = '*';

type WorkflowDatabaseEventSettings = {
  eventName: string;
  fields?: string[];
};

// Undefined when the stored names resolve to nothing, which never matched an event either
const resolveDatabaseEventSettings = ({
  settings: { eventName, fields },
  objectIdByNameSingular,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  settings: WorkflowDatabaseEventSettings;
  objectIdByNameSingular: Partial<Record<string, string>>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): TriggerSettings<'DATABASE_EVENT'> | undefined => {
  const [objectNameSingular, actionName] = eventName.split('.');
  const action = TRIGGER_DATABASE_EVENT_ACTIONS.find(
    (supportedAction) => supportedAction === actionName,
  );
  const objectMetadataId = objectIdByNameSingular[objectNameSingular];

  if (
    (!isDefined(action) && actionName !== WILDCARD) ||
    (!isDefined(objectMetadataId) && objectNameSingular !== WILDCARD)
  ) {
    return undefined;
  }

  // Only an update lists the fields it changed
  const isReadingWatchedFields =
    !isDefined(action) || action === 'updated' || action === 'upserted';

  const watchedFieldMetadataIds =
    isReadingWatchedFields && isNonEmptyArray(fields)
      ? (findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: objectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        })
          ?.fieldIds.map((fieldId) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: fieldId,
              flatEntityMaps: flatFieldMetadataMaps,
            }),
          )
          .filter(isDefined)
          .filter((flatFieldMetadata) => {
            const watchedFieldName = computeDatabaseEventWatchedFieldName(
              toDatabaseEventTriggerManifestField(flatFieldMetadata),
            );

            return (
              isDefined(watchedFieldName) && fields.includes(watchedFieldName)
            );
          })
          .map(({ id }) => id) ?? [])
      : undefined;

  // No update lists a name no field has: other names still match, and alone it matches nothing
  if (
    isDefined(watchedFieldMetadataIds) &&
    watchedFieldMetadataIds.length === 0
  ) {
    return undefined;
  }

  return {
    ...(isDefined(objectMetadataId) && { objectMetadataId }),
    ...(isDefined(action) && { action }),
    ...(isDefined(watchedFieldMetadataIds) && { watchedFieldMetadataIds }),
  };
};

// TODO: workflows have no trigger rows yet, so theirs are read from the active versions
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
      const settings = resolveDatabaseEventSettings({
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
