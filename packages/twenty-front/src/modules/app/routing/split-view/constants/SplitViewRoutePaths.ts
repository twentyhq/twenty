import { AppPath } from 'twenty-shared/types';

import { getSplitViewRoutePath } from '@/app/routing/split-view/utils/getSplitViewRoutePath';

export const SPLIT_VIEW_ROUTE_PATHS = {
  list: getSplitViewRoutePath(AppPath.RecordIndexPage),
} as const;
