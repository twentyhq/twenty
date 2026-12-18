import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
import { AI_CHAT_INBOX_INDEX_PATH } from '@/ai-chat/constants/AiChatInboxIndexPath';

export const getInboxRedirectPath = ({
  threadId,
  isAiChatInboxEnabled,
}: {
  threadId: string | undefined;
  isAiChatInboxEnabled: boolean;
}) => {
  if (!isAiChatInboxEnabled) {
    return getAiChatPagePath({ isInbox: false, threadId: threadId ?? null });
  }

  if (threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    return null;
  }

  if (isDefined(threadId) && isValidUuid(threadId)) {
    return getAiChatPagePath({ isInbox: true, threadId });
  }

  return AI_CHAT_INBOX_INDEX_PATH;
};
