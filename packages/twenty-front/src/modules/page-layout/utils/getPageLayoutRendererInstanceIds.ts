import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { type TargetRecordIdentifier } from '@/ui/layout/contexts/TargetRecordIdentifier';
import { type WorkspaceSurfaceContextValue } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';
import { PageLayoutType } from '~/generated-metadata/graphql';

export const getPageLayoutRendererInstanceIds = ({
  pageLayoutId,
  layoutType,
  targetRecordIdentifier,
  surface,
}: {
  pageLayoutId: string;
  layoutType: PageLayoutType;
  targetRecordIdentifier?: TargetRecordIdentifier;
  surface: Pick<WorkspaceSurfaceContextValue, 'type' | 'instanceId'>;
}) => {
  const surfaceInstanceId = getWorkspaceSurfaceScopedComponentInstanceId({
    componentInstanceId: pageLayoutId,
    surfaceInstanceId: surface.instanceId,
  });
  const isSidePanelLayoutDraft =
    surface.type === 'side-panel' && layoutType !== PageLayoutType.DASHBOARD;

  return {
    pageLayoutInstanceId: isSidePanelLayoutDraft
      ? surfaceInstanceId
      : pageLayoutId,
    surfaceInstanceId,
    tabListInstanceId: getWorkspaceSurfaceScopedComponentInstanceId({
      componentInstanceId: getTabListInstanceIdFromPageLayoutAndRecord({
        pageLayoutId,
        layoutType,
        targetRecordIdentifier,
      }),
      surfaceInstanceId: surface.instanceId,
    }),
  };
};
