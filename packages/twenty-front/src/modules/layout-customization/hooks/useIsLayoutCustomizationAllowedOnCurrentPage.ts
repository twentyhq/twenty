import { useFocusedPaneLocation } from '@/pane-page/hooks/useFocusedPaneLocation';
import { isAiModePath } from '~/utils/isAiModePath';
import { isCoreMetadataItemPath } from '~/utils/isCoreMetadataItemPath';
import { isSettingsPath } from '~/utils/isSettingsPath';

export const useIsLayoutCustomizationAllowedOnCurrentPage = () => {
  const { pathname } = useFocusedPaneLocation();

  return (
    !isAiModePath(pathname) &&
    !isSettingsPath(pathname) &&
    !isCoreMetadataItemPath(pathname)
  );
};
