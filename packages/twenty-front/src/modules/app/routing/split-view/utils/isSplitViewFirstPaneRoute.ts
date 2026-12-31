import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_FIRST_PANE_ROUTE_PATHS } from '@/app/routing/split-view/constants/SplitViewFirstPaneRoutePaths';
import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';

export const isSplitViewFirstPaneRoute = ({
  routePath,
}: Pick<PaneRoute, 'routePath'>) =>
  isDefined(routePath) && SPLIT_VIEW_FIRST_PANE_ROUTE_PATHS.includes(routePath);
