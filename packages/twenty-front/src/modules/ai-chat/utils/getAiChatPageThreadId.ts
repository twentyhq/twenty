import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getInboxRoute } from '@/app/routing/utils/getInboxRoute';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getAiChatPageThreadId = ({
  pathname,
  newAiChatThreadId,
}: {
  pathname: string;
  newAiChatThreadId: string;
}): string | null => {
  const aiChatPageMatch = matchPath(AppPath.AiChat, pathname);
  const { first, second } = getPanePathnames(pathname);
  const urlThreadId =
    aiChatPageMatch?.params.threadId ??
    (isDefined(second) ? getInboxRoute(second)?.threadId : undefined) ??
    getInboxRoute(first ?? pathname)?.threadId;

  if (isDefined(urlThreadId) && isValidUuid(urlThreadId)) {
    return urlThreadId;
  }

  if (
    isDefined(aiChatPageMatch) ||
    urlThreadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT
  ) {
    return newAiChatThreadId;
  }

  return null;
};
