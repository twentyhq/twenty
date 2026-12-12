import type { ComponentProps } from 'react';

import type { WorkspaceSectionListDndKit } from '@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionListDndKit';
import { lazyWithPreload } from '~/utils/lazyWithPreload';

export const LazyWorkspaceSectionListDndKit = lazyWithPreload<
  ComponentProps<typeof WorkspaceSectionListDndKit>
>(() =>
  import('@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionListDndKit').then(
    (module) => ({ default: module.WorkspaceSectionListDndKit }),
  ),
);
