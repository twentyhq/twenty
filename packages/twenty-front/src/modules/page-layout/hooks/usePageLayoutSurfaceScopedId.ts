import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';

export const usePageLayoutSurfaceScopedId = (componentInstanceId: string) => {
  const surface = useWorkspaceSurface();
  return getWorkspaceSurfaceScopedComponentInstanceId({
    componentInstanceId,
    scope: 'secondary-surfaces',
    surfaceType: surface.type,
    surfaceInstanceId: surface.instanceId,
  });
};
