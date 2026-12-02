import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { type WorkspaceSurfaceContextValue } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';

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
  const targetMainContextStore =
    workspaceSurface.type === 'main'
      ? workspaceSurface.instanceId
      : contextStoreInstanceId;

  const usesMainContextStore =
    workspaceSurface.type === 'main' ||
    (!workspaceSurface.ownsRouteLocation &&
      (contextStoreInstanceId === MAIN_CONTEXT_STORE_INSTANCE_ID ||
        contextStoreInstanceId === SPLIT_VIEW_SECOND_PANE_INSTANCE_ID));

  if (usesMainContextStore) {
    return getRecordIndexIdForMainContextStore({
      objectNamePlural,
      viewId,
      contextStoreInstanceId:
        targetMainContextStore ?? MAIN_CONTEXT_STORE_INSTANCE_ID,
    });
  }

  return getWorkspaceSurfaceScopedComponentInstanceId({
    componentInstanceId: getRecordIndexIdFromObjectNamePluralAndViewId(
      objectNamePlural,
      viewId,
    ),
    surfaceType: workspaceSurface.type,
    surfaceInstanceId: workspaceSurface.instanceId,
  });
};
