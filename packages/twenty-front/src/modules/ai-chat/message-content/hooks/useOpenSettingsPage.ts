import { useNavigate } from 'react-router-dom';

import { useOpenSettingsMenu } from '@/navigation/hooks/useOpenSettings';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useOpenSettingsPage = () => {
  const navigate = useNavigate();
  const { openSettingsMenu } = useOpenSettingsMenu();
  const workspaceSurface = useWorkspaceSurface();

  const openSettingsPage = (path: string) => {
    if (
      workspaceSurface.type === 'main' ||
      !workspaceSurface.ownsRouteLocation
    ) {
      openSettingsMenu();
    }

    navigate(path);
  };

  return { openSettingsPage };
};
