import { useLocation } from 'react-router-dom';

import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { matchInboxPath } from '@/ai-chat/utils/matchInboxPath';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useInboxRouteThreadId = () => {
  const { pathname } = useLocation();
  const shouldUseInboxRecordRoutes = useAtomStateValue(
    shouldUseInboxRecordRoutesSelector,
  );

  return matchInboxPath({ pathname, shouldUseInboxRecordRoutes })?.threadId;
};
