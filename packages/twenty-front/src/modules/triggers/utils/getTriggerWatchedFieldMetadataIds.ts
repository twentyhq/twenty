import { isNonEmptyArray } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';

export const getTriggerWatchedFieldMetadataIds = ({
  objectMetadataItem,
  fieldNames,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  fieldNames: string[] | null;
}): string[] | null => {
  const fieldMetadataIds = objectMetadataItem.fields
    .filter((field) =>
      fieldNames?.includes(getFieldMetadataItemGqlFieldName(field)),
    )
    .map(({ id }) => id);

  return isNonEmptyArray(fieldMetadataIds) ? fieldMetadataIds : null;
};
