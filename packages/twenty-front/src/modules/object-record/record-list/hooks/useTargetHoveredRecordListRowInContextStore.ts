import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { targetRecordInRecordListHoveredRowContextStore } from '@/object-record/record-list/utils/targetRecordInRecordListHoveredRowContextStore';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useStore } from 'jotai';

export const useTargetHoveredRecordListRowInContextStore = () => {
  const store = useStore();
  const recordListContextStoreInstanceId =
    useAvailableComponentInstanceIdOrThrow(
      ContextStoreComponentInstanceContext,
    );

  const targetHoveredRecordListRowInContextStore = (recordId: string) =>
    targetRecordInRecordListHoveredRowContextStore({
      store,
      recordListContextStoreInstanceId,
      recordId,
    });

  return { targetHoveredRecordListRowInContextStore };
};
