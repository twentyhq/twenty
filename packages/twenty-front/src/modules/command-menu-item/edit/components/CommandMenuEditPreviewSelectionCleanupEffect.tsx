import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { commandMenuEditTargetSelector } from '@/command-menu-item/edit/states/commandMenuEditTargetSelector';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { mainRecordIndexIdComponentSelector } from '@/object-record/record-index/states/selectors/mainRecordIndexIdComponentSelector';
import { useResetRecordSelectionAtIndex } from '@/object-record/record-selection/hooks/useResetRecordSelectionAtIndex';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const CommandMenuEditPreviewSelectionCleanupEffect = () => {
  const store = useStore();
  const { isEditing, pane, contextStoreInstanceId } = useAtomStateValue(
    commandMenuEditTargetSelector,
  );
  const recordIndexId = useAtomComponentSelectorValue(
    mainRecordIndexIdComponentSelector,
    contextStoreInstanceId,
  );
  const resetRecordSelectionAtIndex = useResetRecordSelectionAtIndex();

  useEffect(() => {
    return () => {
      if (!isEditing || !isDefined(recordIndexId)) {
        return;
      }

      const activeTarget = store.get(commandMenuEditTargetSelector.atom);
      const activeRecordIndexId = store.get(
        mainRecordIndexIdComponentSelector.selectorFamily({
          instanceId: activeTarget.contextStoreInstanceId,
        }),
      );
      const shouldResetPreviewSelection =
        store.get(isLayoutCustomizationModeEnabledState.atom) &&
        store.get(isSidePanelOpenedState.atom) &&
        (!activeTarget.isEditing ||
          activeTarget.pane !== pane ||
          activeRecordIndexId !== recordIndexId);

      if (shouldResetPreviewSelection) {
        resetRecordSelectionAtIndex(recordIndexId);
      }
    };
  }, [isEditing, pane, recordIndexId, resetRecordSelectionAtIndex, store]);

  return null;
};
