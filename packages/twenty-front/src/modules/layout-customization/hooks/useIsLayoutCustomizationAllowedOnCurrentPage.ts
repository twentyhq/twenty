import { useLocation } from 'react-router-dom';

import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isAiModePath } from '~/utils/isAiModePath';
import { isCoreAgentPath } from '~/utils/isCoreAgentPath';
import { isSettingsPath } from '~/utils/isSettingsPath';

export const useIsLayoutCustomizationAllowedOnCurrentPage = () => {
  const { pathname } = useLocation();
  const shouldUseInboxRecordRoutes = useAtomStateValue(
    shouldUseInboxRecordRoutesSelector,
  );

  return (
    !isAiModePath({
      pathname: pathname,
      shouldUseInboxRecordRoutes,
    }) &&
    !isSettingsPath(pathname) &&
    !isCoreAgentPath(pathname)
  );
};
