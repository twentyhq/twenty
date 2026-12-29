import {
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { findWorkflowWatchedFieldMetadataIds } from 'src/modules/workflow/workflow-trigger/utils/find-workflow-watched-field-metadata-ids.util';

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

  const watchedFieldMetadataIds = findWorkflowWatchedFieldMetadataIds({
    action,
    watchedFieldNames: fields,
    objectMetadataId,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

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
