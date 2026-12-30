import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type TriggerRecordEvent } from '@/settings/logic-functions/types/TriggerRecordEvent';
import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';
import { getTriggerWatchedFieldNames } from '@/triggers/utils/getTriggerWatchedFieldNames';

export const getTriggerRecordEvent = ({
  settings: { objectMetadataId, action, watchedFieldMetadataIds },
  objectMetadataItems,
}: {
  settings: Pick<
    TriggerDatabaseEventSettings,
    'objectMetadataId' | 'action' | 'watchedFieldMetadataIds'
  >;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'nameSingular' | 'fields'
  >[];
}): TriggerRecordEvent => {
  const objectMetadataItem = objectMetadataItems.find(
    ({ id }) => id === objectMetadataId,
  );

  return {
    // An object the user cannot see keeps its id rather than reading as every object
    object: isDefined(objectMetadataId)
      ? (objectMetadataItem?.nameSingular ?? objectMetadataId)
      : '*',
    action: action ?? '*',
    updatedFields: getTriggerWatchedFieldNames({
      objectMetadataItem,
      watchedFieldMetadataIds,
    }),
  };
};
