import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

export const getParentRecordIndexPath = ({
  objectNamePlural,
  urlViewId,
  parentViewId,
}: {
  objectNamePlural: string;
  urlViewId: string | null;
  parentViewId: string | undefined;
}) =>
  getAppPath(
    AppPath.RecordIndexPage,
    { objectNamePlural },
    { viewId: isNonEmptyString(urlViewId) ? urlViewId : parentViewId },
  );
