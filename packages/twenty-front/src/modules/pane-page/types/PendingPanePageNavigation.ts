import { type Location } from 'react-router-dom';

import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export type PendingPanePageNavigation = {
  destinationPathname: string | undefined;
  destinationPanePageIds: PanePageIds;
  outgoingLocation?: Location;
};
