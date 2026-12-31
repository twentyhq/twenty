import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { findTriggerRecordEventName } from 'src/engine/metadata-modules/flat-trigger/utils/find-trigger-record-event-name.util';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { printDatabaseEventTriggerSettings } from 'src/engine/workspace-event-emitter/utils/print-database-event-trigger-settings.util';

export const findTriggerRecordEventFilter = ({
  flatTrigger,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatTrigger: FlatTrigger;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): { updatedFields?: string[]; condition?: string } => {
  const eventName = findTriggerRecordEventName({
    flatTrigger,
    flatObjectMetadataMaps,
  });

  if (
    !isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT') ||
    !isDefined(eventName)
  ) {
    return {};
  }

  const { watchedFieldMetadataUniversalIdentifiers, conditionTree } =
    flatTrigger.universalSettings;

  return {
    updatedFields: watchedFieldMetadataUniversalIdentifiers
      ?.filter(isDefined)
      .map(
        (universalIdentifier) =>
          flatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier]
            ?.name,
      )
      .filter(isDefined),
    condition: printDatabaseEventTriggerSettings({
      settings: { eventName, conditionTree },
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }).condition,
  };
};
