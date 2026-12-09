import { isDefined } from 'twenty-shared/utils';

import { type PinnedCommandMenuItemsLayoutKey } from '@/command-menu-item/display/types/PinnedCommandMenuItemsLayoutKey';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPinnedCommandMenuItemsLayoutKey = ({
  isSidePanelFooter,
  panePosition,
}: {
  isSidePanelFooter: boolean;
  panePosition: PanePosition | undefined;
}): PinnedCommandMenuItemsLayoutKey => {
  if (isSidePanelFooter) {
    return 'side-panel-footer';
  }

  if (!isDefined(panePosition)) {
    return 'page-header';
  }

  return `page-header-${panePosition}`;
};
