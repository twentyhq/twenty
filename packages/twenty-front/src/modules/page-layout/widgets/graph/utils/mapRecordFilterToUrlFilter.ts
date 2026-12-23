import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type PersistedRecordFilter } from '@/object-record/record-filter/types/PersistedRecordFilter';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

export type UrlFilter = {
  field: string;
  op: string;
  value: string;
  subField?: string;
  relationTargetField?: string;
};

export const mapRecordFilterToUrlFilter = ({
  recordFilter,
  objectMetadataItem,
  fieldMetadataItemByIdMap,
}: {
  recordFilter: PersistedRecordFilter;
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItemByIdMap: Map<string, FieldMetadataItem>;
}): UrlFilter | null => {
  const fieldMetadataItem = objectMetadataItem.fields.find(
    (field) => field.id === recordFilter.fieldMetadataId,
  );

  if (!isDefined(fieldMetadataItem)) {
    return null;
  }

  const relationTargetFieldMetadataItem = isDefined(
    recordFilter.relationTargetFieldMetadataId,
  )
    ? fieldMetadataItemByIdMap.get(recordFilter.relationTargetFieldMetadataId)
    : undefined;

  if (
    isDefined(recordFilter.relationTargetFieldMetadataId) &&
    !relationTargetFieldMetadataItem?.isActive
  ) {
    return null;
  }

  const urlFilter: UrlFilter = {
    field: fieldMetadataItem.name,
    op: recordFilter.operand,
    value: recordFilter.value ?? '',
  };

  if (isDefined(relationTargetFieldMetadataItem)) {
    urlFilter.relationTargetField = relationTargetFieldMetadataItem.name;
  }

  if (isNonEmptyString(recordFilter.subFieldName)) {
    urlFilter.subField = recordFilter.subFieldName;
  }

  return urlFilter;
};
