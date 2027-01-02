import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { findTriggerRecordEventName } from 'src/engine/metadata-modules/flat-trigger/utils/find-trigger-record-event-name.util';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { printTriggerCondition } from 'src/engine/metadata-modules/trigger/utils/print-trigger-condition.util';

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
  if (
    !isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT') ||
    !isDefined(
      findTriggerRecordEventName({ flatTrigger, flatObjectMetadataMaps }),
    )
  ) {
    return {};
  }

  const { watchedFieldMetadataUniversalIdentifiers } =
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
    condition: printTriggerCondition({
      settings: flatTrigger.settings,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
  };
};
