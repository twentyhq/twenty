import { lazy, type ReactNode, Suspense } from 'react';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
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
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  if (!isNavigationCustomizationEnabled) {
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
