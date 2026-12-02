import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';

export const getRecordIndexIdForMainContextStore = ({
  objectNamePlural,
  viewId = '',
  contextStoreInstanceId,
}: {
  objectNamePlural: string;
  viewId?: string;
  contextStoreInstanceId: string;
}) => {
  const recordIndexId = getRecordIndexIdFromObjectNamePluralAndViewId(
    objectNamePlural,
    viewId,
  );

  return contextStoreInstanceId === SPLIT_VIEW_SECOND_PANE_INSTANCE_ID
    ? getWorkspaceSurfaceScopedComponentInstanceId({
        componentInstanceId: recordIndexId,
        surfaceInstanceId: contextStoreInstanceId,
      })
    : recordIndexId;
};
