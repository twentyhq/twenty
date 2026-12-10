import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

const getRecordShowRecordId = (panePathname: string | null | undefined) =>
  isDefined(panePathname)
    ? matchPath(AppPath.RecordShowPage, panePathname)?.params.objectRecordId
    : undefined;

export const getPaneRecordShowRecordIdByPanePosition = (
  pathname: string,
): Record<PanePosition, string | undefined> => {
  const panePathnames = getPanePathnames(pathname);

  return {
    first: getRecordShowRecordId(panePathnames.first),
    second: getRecordShowRecordId(panePathnames.second),
  };
};
