import { Suspense, useState, type ReactNode } from 'react';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { NavigationSections } from '@/navigation-menu-item/common/constants/NavigationSections';
import { LazyNavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/LazyNavigationMenuItemDndKitProvider';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type PageDragDropProviderProps = {
  children: ReactNode;
};

export const PageDragDropProvider = ({
  children,
}: PageDragDropProviderProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const [hasProviderMounted, setHasProviderMounted] = useState(false);

  if (isNavigationCustomizationEnabled && !hasProviderMounted) {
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
