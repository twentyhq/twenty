import { useCallback, useContext } from 'react';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { useInboxPath } from '@/ai-chat/hooks/useInboxPath';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';

export const useNavigateToInboxThread = () => {
  const appNavigator = useContext(AppNavigatorContext);
  const { getInboxThreadPath } = useInboxPath();

  const navigateToInboxThread = useCallback(
    ({
      threadId,
      replace = false,
    }: {
      threadId: string | null;
      replace?: boolean;
    }) => {
      assertIsDefinedOrThrow(appNavigator);

      const inboxThreadPath = getInboxThreadPath(threadId);
      const state = getCurrentHistoryEntryState();

      if (replace) {
        appNavigator.replace(inboxThreadPath, state);

        return;
      }

      appNavigator.push(inboxThreadPath, state);
    },
    [appNavigator, getInboxThreadPath],
  );

  return { navigateToInboxThread };
};
