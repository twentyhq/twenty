import { isDefined } from 'twenty-shared/utils';

import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';

export const getPanePageRecordIndexId = ({
  objectNamePlural,
  viewId,
  panePageId,
}: {
  objectNamePlural: string;
  viewId: string;
  panePageId: string | null;
}) => {
  const recordIndexId = getRecordIndexIdFromObjectNamePluralAndViewId(
    objectNamePlural,
    viewId,
  );

  return isDefined(panePageId)
    ? getPanePageScopedId({ id: recordIndexId, panePageId })
    : recordIndexId;
};
