import { useEffect, useState } from 'react';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { isRecordTableInitialLoadingComponentState } from '@/object-record/record-table/states/isRecordTableInitialLoadingComponentState';
import { preloadSidePanelPages } from '@/side-panel/utils/preloadSidePanelPages';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

// Covers the pages that never load a record table
const PRELOAD_WITHOUT_RECORD_TABLE_DELAY_MS = 5000;

export const SidePanelPagesPreloadEffect = () => {
  const recordIndexId = useAtomComponentSelectorValue(
    recordIndexIdFromContextStoreComponentSelector,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );
  const isRecordTableInitialLoading = useAtomComponentStateValue(
    isRecordTableInitialLoadingComponentState,
    recordIndexId,
  );
  const [isFirstPageLoaded, setIsFirstPageLoaded] = useState(false);

  if (!isRecordTableInitialLoading && !isFirstPageLoaded) {
    setIsFirstPageLoaded(true);
  }

  useEffect(() => {
    const timeoutId = setTimeout(
      () => setIsFirstPageLoaded(true),
      PRELOAD_WITHOUT_RECORD_TABLE_DELAY_MS,
    );

    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (isFirstPageLoaded) {
      return preloadSidePanelPages();
    }
  }, [isFirstPageLoaded]);

  return null;
};
