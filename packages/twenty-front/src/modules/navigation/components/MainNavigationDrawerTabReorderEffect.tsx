import { lazy, Suspense } from 'react';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuTabReorderEffect = lazy(() =>
  import('@/navigation-menu-item/display/dnd/components/NavigationMenuTabReorderEffect').then(
    (module) => ({ default: module.NavigationMenuTabReorderEffect }),
  ),
);

export const MainNavigationDrawerTabReorderEffect = () => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  if (!isLayoutCustomizationModeEnabled) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <LazyNavigationMenuTabReorderEffect />
    </Suspense>
  );
};
