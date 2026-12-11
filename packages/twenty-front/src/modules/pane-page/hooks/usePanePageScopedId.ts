import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const usePanePageScopedId = (id: string) => {
  const contextStoreInstanceId = useContextStoreInstanceId();

  const contextStoreEntryIdByInstanceId = useAtomFamilyStateValue(
    contextStoreEntryIdByInstanceIdFamilyState,
    contextStoreInstanceId,
  );

  return getPanePageScopedId({
    id,
    panePageId: contextStoreEntryIdByInstanceId,
  });
};
