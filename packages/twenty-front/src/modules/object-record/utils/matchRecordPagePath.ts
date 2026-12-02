import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const matchRecordPagePath = (pathname: string) => {
  const objectNamePlural = matchPath(AppPath.RecordIndexPage, pathname)?.params
    .objectNamePlural;

  if (isDefined(objectNamePlural)) {
    return { type: 'list' as const, objectNamePlural };
  }

  const recordParams = matchPath(AppPath.RecordShowPage, pathname)?.params;

  if (
    isDefined(recordParams?.objectNameSingular) &&
    isDefined(recordParams.objectRecordId)
  ) {
    return {
      type: 'record' as const,
      objectNameSingular: recordParams.objectNameSingular,
      objectRecordId: recordParams.objectRecordId,
    };
  }

  return null;
};
