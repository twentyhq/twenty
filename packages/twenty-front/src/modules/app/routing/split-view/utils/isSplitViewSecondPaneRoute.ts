import { AppPath } from 'twenty-shared/types';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { isSplitViewPaneRoute } from '@/app/routing/split-view/utils/isSplitViewPaneRoute';

export const isSplitViewSecondPaneRoute = (
  paneRoute: Pick<PaneRoute, 'routePath'>,
) =>
  isSplitViewPaneRoute(paneRoute) ||
  paneRoute.routePath === AppPath.AiChatInbox;
