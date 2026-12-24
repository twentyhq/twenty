import { contextStoreIsSingleViewComponentState } from '@/context-store/states/contextStoreIsSingleViewComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';

export const useIsSingleViewPage = () => {
  const { objectNameSingular } = useRecordIndexContextOrThrow();
  const isAllViewsEnabled = useIsAllViewsEnabled(objectNameSingular);
  const contextStoreIsSingleView = useAtomComponentStateValue(
    contextStoreIsSingleViewComponentState,
  );

  return isAllViewsEnabled && contextStoreIsSingleView;
};
