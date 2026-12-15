import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getPaneRecordShowRecordIds = (pathname: string): string[] =>
  Object.values(getPanePathnames(pathname))
    .filter(isDefined)
    .map(
      (panePathname) =>
        matchPath(AppPath.RecordShowPage, panePathname)?.params.objectRecordId,
    )
    .filter(isDefined);
