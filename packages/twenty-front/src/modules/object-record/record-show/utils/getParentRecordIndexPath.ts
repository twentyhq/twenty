import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';

export const getParentRecordIndexPath = ({
  objectNamePlural,
  objectNameSingular,
  urlViewId,
  parentView,
}: {
  objectNamePlural: string;
  objectNameSingular: string;
  urlViewId: string | null;
  parentView:
    | Pick<
        RecordShowParentView,
        'parentViewId' | 'parentViewObjectNameSingular'
      >
    | null
    | undefined;
}) => {
  const parentViewId =
    parentView?.parentViewObjectNameSingular === objectNameSingular
      ? parentView.parentViewId
      : undefined;

  return getAppPath(
    AppPath.RecordIndexPage,
    { objectNamePlural },
    { viewId: isNonEmptyString(urlViewId) ? urlViewId : parentViewId },
  );
};
