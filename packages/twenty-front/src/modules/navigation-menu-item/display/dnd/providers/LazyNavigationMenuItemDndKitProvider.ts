import type { ComponentProps } from 'react';

import type { NavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider';
import { lazyWithPreload } from '~/utils/lazyWithPreload';

export const LazyNavigationMenuItemDndKitProvider = lazyWithPreload<
  ComponentProps<typeof NavigationMenuItemDndKitProvider>
>(() =>
  import('@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider').then(
    (module) => ({ default: module.NavigationMenuItemDndKitProvider }),
  ),
);
