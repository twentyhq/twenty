import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { getPanePageRecordIndexId } from '@/object-record/record-index/utils/getPanePageRecordIndexId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useResetRecordIndexSelection = (
  contextStoreInstanceId?: string,
) => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItem(
    contextStoreInstanceId,
  );

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    contextStoreInstanceId,
  );

  const ambientContextStoreInstanceId = useContextStoreInstanceId();

  const contextStoreEntryIdByInstanceId = useAtomFamilyStateValue(
    contextStoreEntryIdByInstanceIdFamilyState,
    contextStoreInstanceId ?? ambientContextStoreInstanceId,
  );

  const objectNamePlural = objectMetadataItem?.namePlural;

  const hasValidContext = isDefined(objectNamePlural);

  const recordIndexId = hasValidContext
    ? getPanePageRecordIndexId({
        objectNamePlural,
        viewId: contextStoreCurrentViewId ?? '',
        panePageId: contextStoreEntryIdByInstanceId,
      })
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
