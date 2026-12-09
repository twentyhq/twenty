import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export const getRecordIndexObjectNamePluralToCleanUp = ({
  previousPanePage,
  panePageIds,
}: {
  previousPanePage: { id: string | null; pathname: string | null };
  panePageIds: PanePageIds | undefined;
}) => {
  if (!isDefined(previousPanePage.pathname)) {
    return null;
  }

  const isPreviousPanePageStillDisplayed =
    isDefined(previousPanePage.id) &&
    isDefined(panePageIds) &&
    Object.values(panePageIds).includes(previousPanePage.id);

  if (isPreviousPanePageStillDisplayed) {
    return null;
  }

  return (
    matchPath(AppPath.RecordIndexPage, previousPanePage.pathname)?.params
      .objectNamePlural ?? null
  );
};
