import { lazy, Suspense, useState, type ReactNode } from 'react';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { NavigationSections } from '@/navigation-menu-item/common/constants/NavigationSections';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuItemDndKitProvider = lazy(() =>
  import('@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider').then(
    (m) => ({
      default: m.NavigationMenuItemDndKitProvider,
    }),
  ),
);

type PageDragDropProviderProps = {
  children: ReactNode;
};

export const PageDragDropProvider = ({
  children,
}: PageDragDropProviderProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const [hasProviderMounted, setHasProviderMounted] = useState(false);

  if (isLayoutCustomizationModeEnabled && !hasProviderMounted) {
    setHasProviderMounted(true);
  }

  if (!hasProviderMounted) {
    return children;
  }

  return (
    <Suspense fallback={<>{children}</>}>
      <LazyNavigationMenuItemDndKitProvider
        section={NavigationSections.WORKSPACE}
      >
        {children}
      </LazyNavigationMenuItemDndKitProvider>
    </Suspense>
  );
};
