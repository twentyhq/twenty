import { lazy, type ReactNode, Suspense } from 'react';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuTabSortable = lazy(() =>
  import('@/navigation-menu-item/display/dnd/components/NavigationMenuTabSortable').then(
    (module) => ({ default: module.NavigationMenuTabSortable }),
  ),
);

type MainNavigationDrawerSortableTabProps = {
  tabId: string;
  index: number;
  isLastInGroup: boolean;
  isInMoreMenu: boolean;
  children: ReactNode;
};

export const MainNavigationDrawerSortableTab = ({
  tabId,
  index,
  isLastInGroup,
  isInMoreMenu,
  children,
}: MainNavigationDrawerSortableTabProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  if (!isLayoutCustomizationModeEnabled) {
    return children;
  }

  return (
    <Suspense fallback={children}>
      <LazyNavigationMenuTabSortable
        tabId={tabId}
        index={index}
        isLastInGroup={isLastInGroup}
        isInMoreMenu={isInMoreMenu}
      >
        {children}
      </LazyNavigationMenuTabSortable>
    </Suspense>
  );
};
