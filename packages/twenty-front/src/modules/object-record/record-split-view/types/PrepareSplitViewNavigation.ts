import { type To } from 'react-router-dom';

import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

type NavigationTarget = {
  to: To;
  state?: unknown;
};

export type PrepareSplitViewNavigation = (
  target: NavigationTarget & { shouldStayInPane?: boolean },
) => NavigationTarget & { destinationPane: SplitViewPane | null };
