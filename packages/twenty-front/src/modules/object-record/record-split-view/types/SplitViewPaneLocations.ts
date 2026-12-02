import { type Path } from 'react-router-dom';

import { type SplitViewPanePage } from '@/object-record/record-split-view/types/SplitViewPanePage';

export type SplitViewPaneLocations<
  TLocation extends Path = Path & SplitViewPanePage & { state?: unknown },
> = {
  firstPaneLocation: TLocation;
  secondPaneLocation: TLocation;
};
