import { useCallback, useContext } from 'react';
import { type NavigateOptions } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';

export const useNavigateToAiChatRoute = () => {
  const appNavigator = useContext(AppNavigatorContext);

  return useCallback(
    ({
      isInbox,
      threadId,
      options,
    }: {
      isInbox: boolean;
      threadId: string | null;
      options: NavigateOptions;
    }) => {
      assertIsDefinedOrThrow(appNavigator);

      const navigate =
        options.replace === true ? appNavigator.replace : appNavigator.push;

      navigate(
        getAiChatPagePath({ isInbox, threadId }),
        options.state,
        options,
      );
    },
    [appNavigator],
  );
};
