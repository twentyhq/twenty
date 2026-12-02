import { lazyWithPreload } from '~/utils/lazyWithPreload';

export const LazyNavigationMenuItemDndKitProvider = lazyWithPreload(() =>
  import('@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider').then(
    (module) => ({ default: module.NavigationMenuItemDndKitProvider }),
  ),
);
