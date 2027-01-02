import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { Key } from 'ts-key-enum';

import { isSelectedItemIdComponentFamilyState } from '@/ui/layout/selectable-list/states/isSelectedItemIdComponentFamilyState';
import { selectableItemIdsComponentState } from '@/ui/layout/selectable-list/states/selectableItemIdsComponentState';
import { selectedItemIdComponentState } from '@/ui/layout/selectable-list/states/selectedItemIdComponentState';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const useSelectableListHotKeys = ({
  instanceId,
  focusId,
  onSelect,
  onNavigate,
}: {
  instanceId: string;
  focusId: string;
  onSelect?: (itemId: string) => void;
  onNavigate?: (itemId: string) => void;
}) => {
  const store = useStore();

  const handleSelect = useCallback(
    (offset: -1 | 0 | 1) => {
      const selectedItemId = store.get(
        selectedItemIdComponentState.atomFamily({
          instanceId: instanceId,
        }),
      );
      const selectableItemIds = store.get(
        selectableItemIdsComponentState.atomFamily({
          instanceId: instanceId,
        }),
      );

      const currentIndex = isNonEmptyString(selectedItemId)
        ? selectableItemIds.indexOf(selectedItemId)
        : -1;
      const nextId =
        currentIndex === -1
          ? selectableItemIds.at(0)
          : selectableItemIds[
              Math.min(
                Math.max(0, currentIndex + offset),
                selectableItemIds.length - 1,
              )
            ];

      if (isNonEmptyString(nextId)) {
        onNavigate?.(nextId);
      }

      if (selectedItemId !== nextId) {
        if (isNonEmptyString(nextId)) {
          store.set(
            isSelectedItemIdComponentFamilyState.atomFamily({
              instanceId: instanceId,
              familyKey: nextId,
            }),
            true,
          );
          store.set(
            selectedItemIdComponentState.atomFamily({
              instanceId: instanceId,
            }),
            nextId,
          );
          onSelect?.(nextId);
        }

        if (isNonEmptyString(selectedItemId)) {
          store.set(
            isSelectedItemIdComponentFamilyState.atomFamily({
              instanceId: instanceId,
              familyKey: selectedItemId,
            }),
            false,
          );
        }
      }
    },
    [store, instanceId, onSelect, onNavigate],
  );

  useHotkeysOnFocusedElement({
    keys: Key.ArrowUp,
    callback: () => {
      handleSelect(-1);
    },
    focusId,
    dependencies: [handleSelect],
  });

  useHotkeysOnFocusedElement({
    keys: Key.ArrowDown,
    callback: () => {
      handleSelect(1);
    },
    focusId,
    dependencies: [handleSelect],
  });

  useHotkeysOnFocusedElement({
    keys: Key.ArrowLeft,
    callback: () => handleSelect(0),
    focusId,
    dependencies: [handleSelect],
    options: { enableOnFormTags: false },
  });

  useHotkeysOnFocusedElement({
    keys: Key.ArrowRight,
    callback: () => handleSelect(0),
    focusId,
    dependencies: [handleSelect],
    options: { enableOnFormTags: false },
  });
};
