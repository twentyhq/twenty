import { matchRoutes } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type RecordPage } from '@/object-record/types/RecordPage';

const RECORD_PAGE_ROUTES = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

export const matchRecordPagePath = (pathname: string): RecordPage | null => {
  const params = matchRoutes(RECORD_PAGE_ROUTES, { pathname })?.[0]?.params;

  if (isDefined(params?.objectNamePlural)) {
    return {
      type: 'list',
      pathname,
      objectNamePlural: params.objectNamePlural,
    };
  }

  if (
    isDefined(params?.objectNameSingular) &&
    isDefined(params.objectRecordId)
  ) {
    return {
      type: 'record',
      pathname,
      objectNameSingular: params.objectNameSingular,
      objectRecordId: params.objectRecordId,
    };
  }

  return null;
};
