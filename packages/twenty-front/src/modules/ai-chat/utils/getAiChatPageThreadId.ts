import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getInboxRouteParams } from '@/ai-chat/utils/getInboxRouteParams';

export const getAiChatPageThreadId = ({
  pathname,
  newAiChatThreadId,
}: {
  pathname: string;
  newAiChatThreadId: string;
}): string | null => {
  const aiChatPageMatch = matchPath(AppPath.AiChat, pathname);
  const urlThreadId =
    aiChatPageMatch?.params.threadId ?? getInboxRouteParams(pathname)?.threadId;

  if (isDefined(urlThreadId) && isValidUuid(urlThreadId)) {
    return urlThreadId;
  }

  if (isDefined(aiChatPageMatch)) {
    return newAiChatThreadId;
  }

  return urlThreadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT
    ? newAiChatThreadId
    : null;
};
