import { useMemo } from 'react';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getFieldMetadataItemByIdOrThrow } from '@/object-metadata/utils/getFieldMetadataItemByIdOrThrow';
import { isFilterOnActorWorkspaceMemberSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorWorkspaceMemberSubField';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useComputeRelationFilterDisplayValue } from '@/views/hooks/useComputeRelationFilterDisplayValue';
import { getRelationFilterTargetObjectMetadataItems } from '@/views/utils/getRelationFilterTargetObjectMetadataItems';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

type UseComputeRecordRelationFilterDisplayValueParams = {
  recordFilter: RecordFilter;
};

// The stored displayValue is deprecated and empty for filters created without one, so compute the label at runtime.
export const useComputeRecordRelationFilterDisplayValue = ({
  recordFilter,
}: UseComputeRecordRelationFilterDisplayValueParams) => {
  const { objectMetadataItems } = useObjectMetadataItems();

  if (!isDefined(recordFilter.fieldMetadataId)) {
    throw new Error(
      doNotTranslate('recordFilter.fieldMetadataId is not defined'),
    );
  }

  // Nested relation filters resolve records from the leaf relation's target object, direct filters from the source.
  const { fieldMetadataItem } = getFieldMetadataItemByIdOrThrow({
    fieldMetadataId:
      recordFilter.relationTargetFieldMetadataId ??
      recordFilter.fieldMetadataId,
    objectMetadataItems,
  });

  const targetObjectMetadataItems = useMemo(
    () =>
      isFilterOnActorWorkspaceMemberSubField(recordFilter.subFieldName)
        ? objectMetadataItems.filter(
            ({ nameSingular }) =>
              nameSingular === StandardObjectNameSingular.WorkspaceMember,
          )
        : getRelationFilterTargetObjectMetadataItems({
            fieldMetadataItem,
            objectMetadataItems,
          }),
    [fieldMetadataItem, objectMetadataItems, recordFilter.subFieldName],
  );

  return useComputeRelationFilterDisplayValue({
    targetObjectMetadataItems,
    value: recordFilter.value,
  });
};
