import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';

export const getAiChatPagePath = ({
  isInbox,
  threadId,
}: {
  isInbox: boolean;
  threadId: string | null;
}) => {
  if (!isInbox) {
    return getAppPath(AppPath.AiChat, { threadId });
  }

  if (!isDefined(threadId)) {
    return getAppPath(AppPath.AiChatInbox, {
      threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT,
    });
  }

  return getAppPath(AppPath.RecordShowPage, {
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    objectRecordId: threadId,
  });
};
