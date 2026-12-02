import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';

// Only where an id is created for something mounted once per workspace surface; Dropdown, Modal, SelectableList,
// TabList and ScrollWrapper use ids verbatim, so every reader of the returned id shares its state
export const useWorkspaceSurfaceScopedComponentInstanceId = (
  componentInstanceId: string,
) => {
  const workspaceSurface = useWorkspaceSurface();

  return getWorkspaceSurfaceScopedComponentInstanceId({
    componentInstanceId,
    surfaceType: workspaceSurface.type,
    surfaceInstanceId: workspaceSurface.instanceId,
  });
};
