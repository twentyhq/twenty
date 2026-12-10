import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { type ResolvedPaneRoutes } from '@/app/routing/split-view/types/ResolvedPaneRoutes';

export const getDisplayedPaneRoutes = (
  resolvedPaneRoutes: ResolvedPaneRoutes,
): PaneRoute[] => {
  if (resolvedPaneRoutes.type === 'redirect') {
    return [];
  }

  if (resolvedPaneRoutes.type === 'single') {
    return [resolvedPaneRoutes.first];
  }

  return [resolvedPaneRoutes.first, resolvedPaneRoutes.second];
};
