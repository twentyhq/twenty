import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getRecordShowPanePosition = ({
  pathname,
  recordId,
}: {
  pathname: string;
  recordId: string;
}): PanePosition | undefined => {
  const panePathnames = getPanePathnames(pathname);

  const isPaneShowingRecord = (panePathname: string | null | undefined) =>
    isDefined(panePathname) &&
    matchPath(AppPath.RecordShowPage, panePathname)?.params.objectRecordId ===
      recordId;

  if (isPaneShowingRecord(panePathnames.first)) {
    return 'first';
  }

  if (isPaneShowingRecord(panePathnames.second)) {
    return 'second';
  }

  return undefined;
};
