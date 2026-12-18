import { useCallback } from 'react';
import {
  AppPath,
  StandardObjectNameSingular,
  type NavigateOptions,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useNavigateToAiChatRoute = () => {
  const navigate = useNavigateApp();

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
      if (!isInbox) {
        navigate(AppPath.AiChat, { threadId }, undefined, options);
        return;
      }

      if (!isDefined(threadId)) {
        navigate(
          AppPath.AiChatInbox,
          { threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT },
          undefined,
          options,
        );
        return;
      }

      navigate(
        AppPath.RecordShowPage,
        {
          objectNameSingular: StandardObjectNameSingular.InboxThread,
          objectRecordId: threadId,
        },
        undefined,
        options,
      );
    },
    [navigate],
  );
};
