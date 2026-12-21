import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useCombinedFindManyRecords } from '@/object-record/multiple-objects/hooks/useCombinedFindManyRecords';
import { parseRelationFilterValue } from '@/object-record/record-filter/utils/parseRelationFilterValue';
import { computeRelationFilterDisplayValue } from '@/views/utils/computeRelationFilterDisplayValue';
import { getRelationFilterRecordsOperationSignatures } from '@/views/utils/getRelationFilterRecordsOperationSignatures';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const useComputeRelationFilterDisplayValue = ({
  targetObjectMetadataItems,
  value,
}: {
  targetObjectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    | 'nameSingular'
    | 'namePlural'
    | 'labelPlural'
    | 'fields'
    | 'labelIdentifierFieldMetadataId'
    | 'imageIdentifierFieldMetadataId'
  >[];
  value: string;
}) => {
  const { t } = useLingui();

  const {
    isCurrentWorkspaceMemberSelected,
    isCurrentRecordSelected,
    selectedRecordIds,
  } = useMemo(() => parseRelationFilterValue(value), [value]);

  const operationSignatures = useMemo(
    () =>
      getRelationFilterRecordsOperationSignatures({
        targetObjectMetadataItems,
        selectedRecordIds,
      }),
    [selectedRecordIds, targetObjectMetadataItems],
  );

  const { result, loading } = useCombinedFindManyRecords({
    operationSignatures,
    skip: !isNonEmptyArray(operationSignatures),
  });

  if (loading) {
    return { displayValue: t`Loading...`, loading };
  }

  const displayValue = computeRelationFilterDisplayValue({
    targetObjectMetadataItems,
    selectedRecordsByObjectNamePlural: result,
    isCurrentWorkspaceMemberSelected,
    isCurrentRecordSelected,
  });

  return { displayValue, loading };
};
