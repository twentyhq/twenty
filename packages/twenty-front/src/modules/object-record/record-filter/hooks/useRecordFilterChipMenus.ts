import { useStore } from 'jotai';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type DropdownDismissEvent } from 'twenty-ui/components/navigation';

import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';

export const useRecordFilterChipMenus = (menuDropdownIds: string[]) => {
  const store = useStore();
  const { openDropdown } = useOpenDropdown();
  const { closeDropdown } = useCloseDropdown();

  const [chipElement, setChipElement] = useState<HTMLDivElement | null>(null);
  const [segmentElement, setSegmentElement] = useState<HTMLElement | null>(
    null,
  );

  // A chip that mounts again leaves the pressed segment off the page.
  const handleChipElementChange = useCallback(
    (newChipElement: HTMLDivElement | null) => {
      setChipElement(newChipElement);

      if (!isDefined(newChipElement)) {
        setSegmentElement(null);
      }
    },
    [],
  );

  const valueSegmentRef = useCallback(
    (valueSegmentElement: HTMLElement | null) => () =>
      setSegmentElement((currentSegmentElement) =>
        currentSegmentElement === valueSegmentElement
          ? null
          : currentSegmentElement,
      ),
    [],
  );

  const getMenuOpenState = (dropdownId: string) =>
    isDropdownOpenComponentState.atomFamily({ instanceId: dropdownId });

  const getIsMenuOpen = (dropdownId: string) =>
    store.get(getMenuOpenState(dropdownId));

  const subscribeToMenus = (onStoreChange: () => void) => {
    const unsubscribes = menuDropdownIds.map((menuDropdownId) =>
      store.sub(getMenuOpenState(menuDropdownId), onStoreChange),
    );

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  };

  const openMenuDropdownId = useSyncExternalStore(subscribeToMenus, () =>
    menuDropdownIds.find(getIsMenuOpen),
  );

  const getIsAnyMenuOpen = () => menuDropdownIds.some(getIsMenuOpen);

  const openMenu = (dropdownId: string) => {
    openDropdown({ dropdownComponentInstanceIdFromProps: dropdownId });
    menuDropdownIds
      .filter((menuDropdownId) => menuDropdownId !== dropdownId)
      .forEach((menuDropdownId) => closeDropdown(menuDropdownId));
  };

  const closeMenus = () =>
    menuDropdownIds.forEach((menuDropdownId) => closeDropdown(menuDropdownId));

  const isChipPress = (event: DropdownDismissEvent) =>
    chipElement?.contains(event.target) ?? false;

  return {
    menuAnchorElement: segmentElement ?? chipElement,
    setChipElement: handleChipElementChange,
    setSegmentElement,
    valueSegmentRef,
    openMenuDropdownId,
    getIsMenuOpen,
    getIsAnyMenuOpen,
    openMenu,
    closeMenus,
    isChipPress,
  };
};
