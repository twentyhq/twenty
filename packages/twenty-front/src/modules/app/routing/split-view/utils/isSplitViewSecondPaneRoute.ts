import { AppPath } from 'twenty-shared/types';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { isSplitViewRecordPaneRoute } from '@/app/routing/split-view/utils/isSplitViewRecordPaneRoute';

export const isSplitViewSecondPaneRoute = (
  paneRoute: Pick<PaneRoute, 'routePath'>,
) =>
  isSplitViewRecordPaneRoute(paneRoute) ||
  paneRoute.routePath === AppPath.AiChatInbox;
