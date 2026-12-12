import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const focusedPanePageIdSelector = createAtomSelector<string | null>({
  key: 'pane-page/focusedPanePageIdSelector',
  get: ({ get }) =>
    get(
      contextStoreEntryIdByInstanceIdFamilyState,
      MAIN_CONTEXT_STORE_INSTANCE_ID,
    ),
});
