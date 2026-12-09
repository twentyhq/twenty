import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useResetRecordIndexSelection = (
  contextStoreInstanceId: string,
) => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItem(
    contextStoreInstanceId,
  );

  const recordIndexIdFromContextStore = useAtomComponentSelectorValue(
    recordIndexIdFromContextStoreComponentSelector,
    contextStoreInstanceId,
  );

  const hasValidContext = isDefined(objectMetadataItem);

  const recordIndexId = hasValidContext
    ? recordIndexIdFromContextStore
    : PLACEHOLDER_RECORD_INDEX_ID;

  const { resetRecordSelection } = useResetRecordSelection(recordIndexId);

  const resetRecordIndexSelection = useCallback(() => {
    if (!hasValidContext) {
      return;
    }

    resetRecordSelection();
  }, [hasValidContext, resetRecordSelection]);

  return { resetRecordIndexSelection };
};
