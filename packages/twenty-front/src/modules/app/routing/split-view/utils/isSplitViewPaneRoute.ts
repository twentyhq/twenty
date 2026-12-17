import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';

export const isSplitViewPaneRoute = ({
  routePath,
  standaloneDetailPath,
}: Pick<PaneRoute, 'routePath' | 'standaloneDetailPath'>) =>
  routePath === AppPath.RecordIndexPage ||
  routePath === AppPath.RecordShowPage ||
  isDefined(standaloneDetailPath);
