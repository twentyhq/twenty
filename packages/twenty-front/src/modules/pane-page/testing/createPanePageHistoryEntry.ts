import { resolvePath } from 'react-router-dom';

import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const createPanePageHistoryEntry = (path: string) => {
  const location = resolvePath(path);
  const panePathnames = getPanePathnames(location.pathname);

  return {
    ...location,
    locationKey: path,
    panePageIds: {
      first: panePathnames.first ?? location.pathname,
      second: panePathnames.second,
    },
  };
};
