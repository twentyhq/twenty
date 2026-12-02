import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { type WorkspaceSurfaceContextValue } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';

export const getRecordIndexIdForWorkspaceSurface = ({
  objectNamePlural,
  viewId,
  workspaceSurface,
  contextStoreInstanceId,
}: {
  objectNamePlural: string;
  viewId: string;
  workspaceSurface: WorkspaceSurfaceContextValue;
  contextStoreInstanceId?: string;
}) => {
  const recordIndexId = getRecordIndexIdFromObjectNamePluralAndViewId(
    objectNamePlural,
    viewId,
  );

  if (workspaceSurface.type === 'main') {
    return workspaceSurface.instanceId === SPLIT_VIEW_SECOND_PANE_INSTANCE_ID
      ? `${SPLIT_VIEW_SECOND_PANE_INSTANCE_ID}-${recordIndexId}`
      : recordIndexId;
  }

  const isUsingMainContextStore =
    !workspaceSurface.ownsRouteLocation &&
    contextStoreInstanceId === MAIN_CONTEXT_STORE_INSTANCE_ID;

  if (isUsingMainContextStore) {
    return recordIndexId;
  }

  return getWorkspaceSurfaceScopedComponentInstanceId({
    componentInstanceId: recordIndexId,
    surfaceType: workspaceSurface.type,
    surfaceInstanceId: workspaceSurface.instanceId,
  });
};
