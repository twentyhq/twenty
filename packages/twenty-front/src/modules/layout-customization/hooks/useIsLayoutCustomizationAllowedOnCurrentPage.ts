import { useLocation } from 'react-router-dom';

import { useIsSettingsDrawer } from '@/navigation/hooks/useIsSettingsDrawer';
import { isAiModePath } from '~/utils/isAiModePath';
import { isCoreAgentPath } from '~/utils/isCoreAgentPath';
import { isSettingsPath } from '~/utils/isSettingsPath';

export const useIsLayoutCustomizationAllowedOnCurrentPage = () => {
  const { pathname } = useLocation();
  const isSettingsDrawer = useIsSettingsDrawer();

  return (
    !isAiModePath(pathname) &&
    (!isSettingsPath(pathname) || !isSettingsDrawer) &&
    !isCoreAgentPath(pathname)
  );
};
