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
  children: ReactNode;
};

export const MainNavigationDrawerSortableTab = ({
  tabId,
  index,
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
      <LazyNavigationMenuTabSortable tabId={tabId} index={index}>
        {children}
      </LazyNavigationMenuTabSortable>
    </Suspense>
  );
};
