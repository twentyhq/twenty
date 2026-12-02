import { matchRoutes } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPaneRecordPage } from '@/object-record/record-split-view/types/SplitViewPaneRecordPage';

const SPLIT_VIEW_PANE_RECORD_ROUTES = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

export const parseSplitViewListOrRecordPageFromPathname = (
  pathname: string,
): SplitViewPaneRecordPage | null => {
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
