import { matchRoutes } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPanePage } from '@/object-record/record-split-view/types/SplitViewPanePage';

const SPLIT_VIEW_PANE_RECORD_ROUTES = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

export const parseSplitViewPageFromPanePathname = (
  pathname: string,
): SplitViewPanePage | null => {
  const [match] =
    matchRoutes(SPLIT_VIEW_PANE_RECORD_ROUTES, { pathname }) ?? [];
  const { objectNamePlural, objectNameSingular, objectRecordId } =
    match?.params ?? {};

  if (isDefined(objectNamePlural)) {
    return {
      type: 'list',
      pathname,
      objectNamePlural,
    };
  }

  if (isDefined(objectNameSingular) && isDefined(objectRecordId)) {
    return {
      type: 'record',
      pathname,
      objectNameSingular,
      objectRecordId,
    };
  }

  return null;
};
