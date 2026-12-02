import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import {
  isFieldMetadataItemAvailableAsCalendarField,
  isFieldMetadataItemAvailableAsWidgetGroupByField,
} from 'twenty-shared/utils';

export const getRecordTableWidgetLayoutDefaultFields = (
  objectMetadataItem:
    | Pick<EnrichedObjectMetadataItem, 'readableFields'>
    | undefined,
) => {
  const readableFields = objectMetadataItem?.readableFields ?? [];

  return {
    defaultGroupByFieldMetadataItem:
      readableFields.find(isFieldMetadataItemAvailableAsWidgetGroupByField) ??
      null,
    defaultCalendarFieldMetadataItem:
      readableFields.find(isFieldMetadataItemAvailableAsCalendarField) ?? null,
  };
};
