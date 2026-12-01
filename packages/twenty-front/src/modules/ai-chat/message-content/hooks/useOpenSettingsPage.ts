import { useNavigate } from 'react-router-dom';

import { useOpenSettingsMenu } from '@/navigation/hooks/useOpenSettings';

export const useOpenSettingsPage = () => {
  const navigate = useNavigate();
  const { openSettingsMenu } = useOpenSettingsMenu();

  const openSettingsPage = (path: string) => {
    openSettingsMenu();
    navigate(path);
  };

  return { openSettingsPage };
};
