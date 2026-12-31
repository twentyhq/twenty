import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';

export const getTriggerWatchedFieldNames = ({
  objectMetadataItem,
  watchedFieldMetadataIds,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'> | undefined;
  watchedFieldMetadataIds: TriggerDatabaseEventSettings['watchedFieldMetadataIds'];
}): string[] =>
  (watchedFieldMetadataIds ?? [])
    .map((watchedId) =>
      objectMetadataItem?.fields.find(({ id }) => id === watchedId),
    )
    .filter(isDefined)
    .map(getFieldMetadataItemGqlFieldName);
