import { useStore } from 'jotai';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useIsRecordIndexRestoredFromSplitView } from '@/object-record/record-index/hooks/useIsRecordIndexRestoredFromSplitView';
import { ScrollRestorationEffect } from '@/ui/utilities/scroll/components/ScrollRestorationEffect';
import { scrollWrapperScrollLeftComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollLeftComponentState';
import { scrollWrapperScrollTopComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollTopComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const RecordIndexScrollRestoration = () => {
  const store = useStore();
  const isRestoredFromSplitView = useIsRecordIndexRestoredFromSplitView();
  const scrollTopAtom = useAtomComponentStateCallbackState(
    scrollWrapperScrollTopComponentState,
  );
  const scrollLeftAtom = useAtomComponentStateCallbackState(
    scrollWrapperScrollLeftComponentState,
  );

  const savedScrollPosition = useMemo(() => {
    if (!isRestoredFromSplitView) {
      return;
    }

    return {
      scrollTop: store.get(scrollTopAtom),
      scrollLeft: store.get(scrollLeftAtom),
    };
  }, [isRestoredFromSplitView, scrollLeftAtom, scrollTopAtom, store]);

  if (!isDefined(savedScrollPosition)) {
    return null;
  }

  return (
    <ScrollRestorationEffect
      scrollTop={savedScrollPosition.scrollTop}
      scrollLeft={savedScrollPosition.scrollLeft}
    />
  );
};
