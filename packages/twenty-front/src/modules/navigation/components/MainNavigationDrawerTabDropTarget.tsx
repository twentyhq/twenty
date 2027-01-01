import { lazy, type ReactNode, Suspense } from 'react';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuTabDropTarget = lazy(() =>
  import('@/navigation-menu-item/display/dnd/components/NavigationMenuTabDropTarget').then(
    (module) => ({ default: module.NavigationMenuTabDropTarget }),
  ),
);

type MainNavigationDrawerTabDropTargetProps = {
  tabId: string | null;
  children: ReactNode;
};

export const MainNavigationDrawerTabDropTarget = ({
  tabId,
  children,
}: MainNavigationDrawerTabDropTargetProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  if (!isNavigationCustomizationEnabled) {
    return children;
  }

  return (
    <Suspense fallback={children}>
      <LazyNavigationMenuTabDropTarget tabId={tabId}>
        {children}
      </LazyNavigationMenuTabDropTarget>
    </Suspense>
  );
};
