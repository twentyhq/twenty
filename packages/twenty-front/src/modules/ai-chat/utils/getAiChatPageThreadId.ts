import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { LEGACY_AGENT_CHAT_THREAD_OBJECT_NAME_SINGULAR } from '@/object-core/constants/LegacyAgentChatThreadObjectNameSingular';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';
import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';

export const getAiChatPageThreadId = ({
  pathname,
  newAiChatThreadId,
}: {
  pathname: string;
  newAiChatThreadId: string;
}): string | null => {
  for (const panePathname of Object.values(getPanePathnames(pathname)).filter(
    isDefined,
  )) {
    const aiChatPageMatch = matchPath(AppPath.AiChat, panePathname);
    const urlThreadId = (
      aiChatPageMatch ?? matchPath(AppPath.AiChatInbox, panePathname)
    )?.params.threadId;

    if (isDefined(urlThreadId) && isValidUuid(urlThreadId)) {
      return urlThreadId;
    }

    if (
      isDefined(aiChatPageMatch) ||
      urlThreadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT
    ) {
      return newAiChatThreadId;
    }

    const params = matchPath(AppPath.RecordShowPage, panePathname)?.params;

    if (
      (params?.objectNameSingular === StandardObjectNameSingular.InboxThread ||
        params?.objectNameSingular ===
          LEGACY_AGENT_CHAT_THREAD_OBJECT_NAME_SINGULAR) &&
      isDefined(params.objectRecordId) &&
      isValidUuid(params.objectRecordId)
    ) {
      return params.objectRecordId;
    }
  }

  return null;
};
