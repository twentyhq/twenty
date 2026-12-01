import { type ReactNode, useCallback, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useSelectableListHotKeys } from '@/ui/layout/selectable-list/hooks/internal/useSelectableListHotKeys';
import { useSyncSelectableListItems } from '@/ui/layout/selectable-list/hooks/internal/useSyncSelectableListItems';
import { SelectableListNativeItemRefsContext } from '@/ui/layout/selectable-list/states/contexts/SelectableListNativeItemRefsContext';
import { SelectableListComponentInstanceContext } from '@/ui/layout/selectable-list/states/contexts/SelectableListComponentInstanceContext';
import { type SelectableListPreselection } from '@/ui/layout/selectable-list/types/SelectableListPreselection';
import { SelectableListContextProvider } from '@/ui/layout/selectable-list/states/contexts/SelectableListContext';

type SelectableListProps = {
  children: ReactNode;
  selectableItemIdArray?: string[];
  selectableItemIdMatrix?: string[][];
  onSelect?: (selected: string) => void;
  selectableListInstanceId: string;
  focusId: string;
  preselection?: SelectableListPreselection;
};

export const SelectableList = ({
  children,
  selectableItemIdArray,
  selectableItemIdMatrix,
  selectableListInstanceId,
  onSelect,
  focusId,
  preselection = 'first-item',
}: SelectableListProps) => {
  const [nativeItemRefs] = useState(() => new Map<string, HTMLElement>());

  const focusNativeItem = useCallback(
    (itemId: string) => {
      for (const nativeItem of nativeItemRefs.values()) {
        if (nativeItem !== document.activeElement) {
          continue;
        }

        const nextNativeItem = nativeItemRefs.get(itemId);

        if (!isDefined(nextNativeItem)) {
          nativeItem.blur();
          return;
        }

        nextNativeItem.focus();
        return;
      }
    },
    [nativeItemRefs],
  );

  useSelectableListHotKeys({
    instanceId: selectableListInstanceId,
    focusId,
    onSelect,
    onNavigate: focusNativeItem,
  });

  useSyncSelectableListItems({
    selectableListInstanceId,
    selectableItemIdArray,
    selectableItemIdMatrix,
    preselection,
  });

  return (
    <SelectableListComponentInstanceContext.Provider
      value={{
        instanceId: selectableListInstanceId,
      }}
    >
      <SelectableListNativeItemRefsContext.Provider value={nativeItemRefs}>
        <SelectableListContextProvider value={{ focusId }}>
          {children}
        </SelectableListContextProvider>
      </SelectableListNativeItemRefsContext.Provider>
    </SelectableListComponentInstanceContext.Provider>
  );
};
