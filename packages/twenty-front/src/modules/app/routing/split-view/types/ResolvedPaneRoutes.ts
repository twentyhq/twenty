import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';

export type ResolvedPaneRoutes =
  | { type: 'single'; first: PaneRoute }
  | { type: 'split'; first: PaneRoute; second: PaneRoute }
  | { type: 'redirect'; to: string };
