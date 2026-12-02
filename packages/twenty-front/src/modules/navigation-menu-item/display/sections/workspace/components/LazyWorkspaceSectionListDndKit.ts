import { lazyWithPreload } from '~/utils/lazyWithPreload';

export const LazyWorkspaceSectionListDndKit = lazyWithPreload(() =>
  import('@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionListDndKit').then(
    (module) => ({ default: module.WorkspaceSectionListDndKit }),
  ),
);
