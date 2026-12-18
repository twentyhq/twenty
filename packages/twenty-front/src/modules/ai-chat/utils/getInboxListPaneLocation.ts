import { matchPath, type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';

export const getInboxListPaneLocation = (location: Path): Path | null => {
  const firstPaneLocation = getPaneLocation({
    location,
    panePosition: 'first',
  });

  const isInboxListPane =
    matchPath(AppPath.RecordIndexPage, firstPaneLocation.pathname)?.params
      .objectNamePlural === StandardObjectNamePlural.InboxThread;

  return isInboxListPane ? firstPaneLocation : null;
};
