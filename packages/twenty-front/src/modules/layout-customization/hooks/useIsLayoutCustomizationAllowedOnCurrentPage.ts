import { useLocation } from 'react-router-dom';

import { isAiModePath } from '~/utils/isAiModePath';
import { isCoreMetadataItemPath } from '~/utils/isCoreMetadataItemPath';
import { isSettingsPath } from '~/utils/isSettingsPath';

export const useIsLayoutCustomizationAllowedOnCurrentPage = () => {
  const { pathname } = useLocation();

  return (
    !isAiModePath(pathname) &&
    !isSettingsPath(pathname) &&
    !isCoreMetadataItemPath(pathname)
  );
};
