import { type useStore } from 'jotai';

import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';
import { getPanePagePointers } from '@/pane-page/utils/getPanePagePointers';

export const setPanePagePointers = ({
  store,
  panePageIds,
}: {
  store: ReturnType<typeof useStore>;
  panePageIds: PanePageIds;
}) => {
  const panePagePointers = getPanePagePointers({
    panePageIds,
    focusedPanePosition: store.get(focusedPanePositionState.atom),
  });

  Object.entries(panePagePointers).forEach(
    ([panePagePointerName, panePageId]) =>
      store.set(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
          panePagePointerName,
        ),
        panePageId,
      ),
  );
};
