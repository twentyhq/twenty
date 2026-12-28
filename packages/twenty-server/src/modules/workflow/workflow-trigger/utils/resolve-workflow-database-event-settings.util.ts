import {
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerSettings,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { toDatabaseEventTriggerManifestField } from 'src/engine/core-modules/application/application-manifest/utils/to-database-event-trigger-manifest-field.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const WILDCARD = '*';

type WorkflowDatabaseEventSettings = {
  eventName: string;
  fields?: string[];
};

export const resolveWorkflowDatabaseEventSettings = ({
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
