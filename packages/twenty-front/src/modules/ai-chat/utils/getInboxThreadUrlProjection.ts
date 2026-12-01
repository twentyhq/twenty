import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';
import { getInboxPath } from '@/ai-chat/utils/getInboxPath';
import { matchInboxPath } from '@/ai-chat/utils/matchInboxPath';

export const getInboxThreadUrlProjection = ({
  pathname,
  search,
  threadId,
  isNewChat,
  inboxRecordRouteObjectNames,
}: {
  pathname: string;
  search: string;
  threadId: string;
  isNewChat: boolean;
  inboxRecordRouteObjectNames: InboxRecordRouteObjectNames | null;
}) => {
  const inboxPathMatch = matchInboxPath({
    pathname,
    inboxRecordRouteObjectNames,
  });

  if (!isDefined(inboxPathMatch)) {
    return null;
  }

  return {
    inboxThreadPath: getInboxPath({
      threadId: isNewChat ? AI_CHAT_NEW_THREAD_PATH_SEGMENT : threadId,
      inboxRecordRouteObjectNames: inboxPathMatch.isRecordRoute
        ? inboxRecordRouteObjectNames
        : null,
      viewId: new URLSearchParams(search).get('viewId'),
    }),
    shouldReplace: isDefined(inboxPathMatch.threadId),
  };
};
