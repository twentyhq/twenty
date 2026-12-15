import { isNull } from '@sniptt/guards';
import { type LeafFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isRecordMatchingFilter } from '@/object-record/record-filter/utils/isRecordMatchingFilter';

export const isUnloadedRelationRuledOutByJoinColumn = ({
  joinColumnValue,
  relatedRecordIdFilter,
  relationTargetObjectMetadataItem,
  objectMetadataItems,
}: {
  joinColumnValue: string | null | undefined;
  relatedRecordIdFilter: LeafFilter | undefined;
  relationTargetObjectMetadataItem: EnrichedObjectMetadataItem | undefined;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): boolean => {
  if (isNull(joinColumnValue)) {
    return true;
  }

  if (
    !isDefined(joinColumnValue) ||
    !isDefined(relatedRecordIdFilter) ||
    !isDefined(relationTargetObjectMetadataItem)
  ) {
    return false;
  }

  return !isRecordMatchingFilter({
    record: { id: joinColumnValue },
    filter: { id: relatedRecordIdFilter },
    objectMetadataItem: relationTargetObjectMetadataItem,
    objectMetadataItems,
  });
};
