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
}) =>
  getPanePageScopedId({
    id: getRecordIndexIdFromObjectNamePluralAndViewId(objectNamePlural, viewId),
    panePageId,
  });
