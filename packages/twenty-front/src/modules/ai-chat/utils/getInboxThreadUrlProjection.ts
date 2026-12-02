import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getInboxPath } from '@/ai-chat/utils/getInboxPath';
import { matchInboxPath } from '@/ai-chat/utils/matchInboxPath';

export const getInboxThreadUrlProjection = ({
  pathname,
  search,
  threadId,
  isNewChat,
  shouldUseInboxRecordRoutes,
}: {
  pathname: string;
  search: string;
  threadId: string;
  isNewChat: boolean;
  shouldUseInboxRecordRoutes: boolean;
}) => {
  const inboxPathMatch = matchInboxPath({
    pathname,
    shouldUseInboxRecordRoutes,
  });

  if (!isDefined(inboxPathMatch)) {
    return null;
  }

  return {
    inboxThreadPath: getInboxPath({
      threadId: isNewChat ? AI_CHAT_NEW_THREAD_PATH_SEGMENT : threadId,
      shouldUseInboxRecordRoutes: inboxPathMatch.isRecordRoute,
      viewId: new URLSearchParams(search).get('viewId'),
    }),
    shouldReplace: isDefined(inboxPathMatch.threadId),
  };
};
