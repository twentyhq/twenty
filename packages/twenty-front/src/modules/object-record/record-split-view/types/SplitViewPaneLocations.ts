import { type Path } from 'react-router-dom';

import { type RecordPage } from '@/object-record/types/RecordPage';

export type SplitViewPaneLocations<
  TLocation extends Path = Path & RecordPage & { state?: unknown },
> = {
  firstPaneLocation: TLocation;
  secondPaneLocation: TLocation;
};
