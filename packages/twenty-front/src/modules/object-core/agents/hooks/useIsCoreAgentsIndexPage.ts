import { AppPath } from 'twenty-shared/types';

import { useFocusedPaneLocation } from '@/pane-page/hooks/useFocusedPaneLocation';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const useIsCoreAgentsIndexPage = () => {
  const { pathname } = useFocusedPaneLocation();

  return isMatchingPathname(pathname, AppPath.AgentIndexPage);
};
