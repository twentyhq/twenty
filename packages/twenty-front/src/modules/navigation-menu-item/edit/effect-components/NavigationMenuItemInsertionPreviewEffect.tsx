import { useLayoutEffect } from 'react';

import { navigationMenuItemInsertionPreviewState } from '@/navigation-menu-item/common/states/navigationMenuItemInsertionPreviewState';
import { type NavigationMenuItemSection } from '@/navigation-menu-item/common/types/NavigationMenuItemSection';
import { useAnimateNavigationMenuRowsChange } from '@/navigation-menu-item/edit/animation/hooks/useAnimateNavigationMenuRowsChange';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type NavigationMenuItemInsertionPreviewEffectProps = {
  dropdownId: string;
  section: NavigationMenuItemSection;
  parentId: string | null;
  index: number;
};

// The preview follows the add flow's lifetime, including nested menu pages,
// and re-syncs while it stays open as the insertion point moves.
export const NavigationMenuItemInsertionPreviewEffect = ({
  dropdownId,
  section,
  parentId,
  index,
}: NavigationMenuItemInsertionPreviewEffectProps) => {
  const setNavigationMenuItemInsertionPreview = useSetAtomState(
    navigationMenuItemInsertionPreviewState,
  );
  const { animateNavigationMenuRowsChange } =
    useAnimateNavigationMenuRowsChange(section);

  useLayoutEffect(() => {
    animateNavigationMenuRowsChange(() =>
      setNavigationMenuItemInsertionPreview({
        dropdownId,
        section,
        parentId,
        index,
      }),
    );

    return () =>
      setNavigationMenuItemInsertionPreview((preview) =>
        preview?.dropdownId === dropdownId ? null : preview,
      );
  }, [
    dropdownId,
    section,
    parentId,
    index,
    setNavigationMenuItemInsertionPreview,
    animateNavigationMenuRowsChange,
  ]);

  return <></>;
};
