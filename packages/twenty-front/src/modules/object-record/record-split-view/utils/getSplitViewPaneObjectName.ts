import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const getSplitViewPaneObjectName = (pathname: string) => {
  const objectNamePlural = matchPath(AppPath.RecordIndexPage, pathname)?.params
    .objectNamePlural;

  if (isDefined(objectNamePlural)) {
    return { objectName: objectNamePlural, objectNameType: 'plural' as const };
  }

  const objectNameSingular = matchPath(AppPath.RecordShowPage, pathname)?.params
    .objectNameSingular;

  if (isDefined(objectNameSingular)) {
    return {
      objectName: objectNameSingular,
      objectNameType: 'singular' as const,
    };
  }

  return null;
};
