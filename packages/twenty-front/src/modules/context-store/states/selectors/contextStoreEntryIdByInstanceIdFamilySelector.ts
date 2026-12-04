import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const contextStoreEntryIdByInstanceIdFamilySelector =
  createAtomFamilySelector<string, string>({
    key: 'contextStoreEntryIdByInstanceIdFamilySelector',
    get:
      (contextStoreInstanceId) =>
      ({ get }) =>
        contextStoreInstanceId === MAIN_CONTEXT_STORE_INSTANCE_ID
          ? get(mainPanePageInstanceIdSelector)
          : contextStoreInstanceId,
  });
