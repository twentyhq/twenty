import { lazy, type ReactNode, Suspense } from 'react';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuTabMoreButtonDropTarget = lazy(() =>
  import('@/navigation-menu-item/display/dnd/components/NavigationMenuTabMoreButtonDropTarget').then(
    (module) => ({ default: module.NavigationMenuTabMoreButtonDropTarget }),
  ),
);

type MainNavigationDrawerMoreTabsDropTargetProps = {
  children: ReactNode;
};

export const MainNavigationDrawerMoreTabsDropTarget = ({
  children,
}: MainNavigationDrawerMoreTabsDropTargetProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  if (!isLayoutCustomizationModeEnabled) {
    return children;
  }

  return (
    <Suspense fallback={children}>
      <LazyNavigationMenuTabMoreButtonDropTarget>
        {children}
      </LazyNavigationMenuTabMoreButtonDropTarget>
    </Suspense>
  );
};
