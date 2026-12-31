import { lazy, Suspense } from 'react';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuTabReorderEffect = lazy(() =>
  import('@/navigation-menu-item/display/dnd/components/NavigationMenuTabReorderEffect').then(
    (module) => ({ default: module.NavigationMenuTabReorderEffect }),
  ),
);

export const MainNavigationDrawerTabReorder = () => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  if (!isNavigationCustomizationEnabled) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <LazyNavigationMenuTabReorderEffect />
    </Suspense>
  );
};
