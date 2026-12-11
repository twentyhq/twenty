import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildIdentifierGqlFields } from '@/object-record/graphql/record-gql-fields/utils/buildIdentifierGqlFields';
import { useCombinedFindManyRecords } from '@/object-record/multiple-objects/hooks/useCombinedFindManyRecords';
import { parseRelationFilterValue } from '@/object-record/record-field/ui/form-types/utils/parseRelationFilterValue';
import { computeRelationFilterDisplayValue } from '@/views/utils/computeRelationFilterDisplayValue';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { type RecordGqlOperationSignature } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const useComputeRelationFilterDisplayValue = ({
  targetObjectMetadataItems,
  value,
}: {
  targetObjectMetadataItems: EnrichedObjectMetadataItem[];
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
      isNonEmptyArray(selectedRecordIds)
        ? targetObjectMetadataItems.map(
            (targetObjectMetadataItem): RecordGqlOperationSignature => ({
              objectNameSingular: targetObjectMetadataItem.nameSingular,
              variables: { filter: { id: { in: selectedRecordIds } } },
              fields: buildIdentifierGqlFields(targetObjectMetadataItem),
            }),
          )
        : [],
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
