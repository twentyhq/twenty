import { type Path } from 'react-router-dom';

import { type SplitViewPaneRecordPage } from '@/object-record/record-split-view/types/SplitViewPaneRecordPage';

export type SplitViewPaneLocations<
  TLocation extends Path = Path & SplitViewPaneRecordPage & { state?: unknown },
> = {
  firstPaneLocation: TLocation;
  secondPaneLocation: TLocation;
};
